import math
import threading
import time
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, Field

import config
from routes import geofence
from services import db
from services.auth import optional_user, require_user
from services.geo import haversine, store
from services.hub import hub, iso, serialize_position

router = APIRouter(tags=["positions"])
_ingest_lock = threading.Lock()
_meta_cache = {}


class PositionIn(BaseModel):
    latitude: float
    longitude: float
    accuracy: float | None = Field(default=None, ge=0, le=100000)
    altitude: float | None = Field(default=None, ge=-1000, le=10000)
    speed: float | None = Field(default=None, ge=0, le=100)
    heading: float | None = Field(default=None, ge=0, le=360)
    timestamp: float | str | None = None
    user_id: int | None = None
    simulated: bool = False


class PositionError(Exception):
    def __init__(self, status, message, code):
        self.status, self.message, self.code = status, message, code


def parse_timestamp(value):
    now = datetime.now(timezone.utc)
    if value is None:
        return now
    try:
        if isinstance(value, (int, float)):
            ts = datetime.fromtimestamp(value / 1000 if value > 1e11 else value, tz=timezone.utc)
        else:
            ts = datetime.fromisoformat(value.replace("Z", "+00:00"))
            if ts.tzinfo is None:
                ts = ts.replace(tzinfo=timezone.utc)
    except (ValueError, OverflowError, OSError):
        raise PositionError(422, "Neispravan timestamp.", "bad_timestamp")
    if ts - now > timedelta(seconds=60):
        raise PositionError(422, "Timestamp je u budućnosti.", "future_timestamp")
    if now - ts > timedelta(minutes=10):
        raise PositionError(422, "Timestamp je prestar.", "stale_timestamp")
    return ts


def user_meta(user):
    cached = _meta_cache.get(user["id"])
    if cached and time.time() - cached[0] < 60:
        return cached[1]
    if user["role"] == "runner":
        row = db.fetch_one("SELECT bib_number, category_id FROM runners WHERE user_id = %s", (user["id"],)) or {}
    else:
        row = db.fetch_one(
            "SELECT s.name AS section_name FROM volunteers v LEFT JOIN race_route_sections s ON s.id = v.section_id WHERE v.user_id = %s",
            (user["id"],),
        ) or {}
    _meta_cache[user["id"]] = (time.time(), row)
    return row


def ingest(user, payload: PositionIn):
    if user["role"] not in ("runner", "volunteer"):
        raise PositionError(403, "Samo trkači i volonteri šalju poziciju.", "forbidden_role")
    if payload.user_id is not None and payload.user_id != user["id"]:
        raise PositionError(403, "Ne možete slati poziciju za drugog korisnika.", "forbidden_user")
    if not (-90 <= payload.latitude <= 90 and -180 <= payload.longitude <= 180) or any(
        math.isnan(v) for v in (payload.latitude, payload.longitude)
    ):
        raise PositionError(422, "Neispravne koordinate.", "bad_coordinates")
    if payload.accuracy is not None and payload.accuracy > 2 * config.MAX_ACCURACY:
        raise PositionError(422, "GPS tačnost je preslaba.", "inaccurate")
    recorded = parse_timestamp(payload.timestamp).astimezone(timezone.utc).replace(tzinfo=None)
    low_accuracy = payload.accuracy is not None and payload.accuracy > config.MAX_ACCURACY

    meta = user_meta(user)
    with _ingest_lock:
        last = db.fetch_one("SELECT latitude, longitude, recorded_at, route_km FROM positions WHERE user_id = %s", (user["id"],))
        speed = payload.speed
        if last:
            dt = (recorded - last["recorded_at"]).total_seconds()
            if dt <= 0:
                return {"accepted": False, "reason": "stale", "duplicate": True}
            moved = haversine(last["latitude"], last["longitude"], payload.latitude, payload.longitude)
            limit = config.MAX_RUNNER_SPEED if user["role"] == "runner" else config.MAX_VOLUNTEER_SPEED
            if moved > 30 and moved / dt > limit and not (payload.simulated and config.ALLOW_SIMULATION):
                raise PositionError(422, "Nerealističan skok pozicije.", "unrealistic_jump")
            if moved < 3 and dt < 10:
                db.execute("UPDATE positions SET recorded_at = %s WHERE user_id = %s", (recorded, user["id"]))
                return {"accepted": True, "duplicate": True}
            if speed is None:
                speed = moved / dt

        route = store.for_category(meta.get("category_id")) if user["role"] == "runner" else store.primary()
        distance_m = route_km = None
        event = None
        if route:
            distance_m, along = route.measure(payload.latitude, payload.longitude)
            route_km = along / 1000
            if user["role"] == "runner" and not low_accuracy:
                event = geofence.evaluate(user["id"], route, payload.latitude, payload.longitude, distance_m, recorded)

        values = (
            user["id"], user["role"], payload.latitude, payload.longitude, payload.accuracy, payload.altitude,
            speed, payload.heading, distance_m, route_km, recorded,
        )
        db.execute(
            "INSERT INTO positions (user_id, role, latitude, longitude, accuracy, altitude, speed, heading, distance_from_route_m, route_km, recorded_at) "
            "VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON DUPLICATE KEY UPDATE role=VALUES(role), latitude=VALUES(latitude), "
            "longitude=VALUES(longitude), accuracy=VALUES(accuracy), altitude=VALUES(altitude), speed=VALUES(speed), "
            "heading=VALUES(heading), distance_from_route_m=VALUES(distance_from_route_m), route_km=VALUES(route_km), recorded_at=VALUES(recorded_at)",
            values,
        )
        db.execute(
            "INSERT INTO position_history (user_id, latitude, longitude, accuracy, altitude, speed, heading, distance_from_route_m, recorded_at) "
            "VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)",
            (user["id"], payload.latitude, payload.longitude, payload.accuracy, payload.altitude, speed, payload.heading, distance_m, recorded),
        )

    row = {
        "user_id": user["id"], "role": user["role"], "latitude": payload.latitude, "longitude": payload.longitude,
        "accuracy": payload.accuracy, "speed": speed, "heading": payload.heading, "route_km": route_km,
        "distance_from_route_m": distance_m, "recorded_at": recorded, "name": user["name"], "phone": user.get("phone"),
        "bib_number": meta.get("bib_number"), "section_name": meta.get("section_name"),
        "off_route": geofence.is_off_route(user["id"]),
    }
    return {"accepted": True, "row": row, "event": event, "distance_from_route_m": distance_m, "route_km": route_km}


async def broadcast_result(user, result):
    if not result.get("row"):
        return
    row = result["row"]
    await hub.broadcast(lambda viewer: {"type": "position", "data": serialize_position(row, viewer)})
    event = result.get("event")
    if event:
        payload = {
            "type": "geofence", **event, "user_id": user["id"], "name": user["name"], "bib": row.get("bib_number"),
            "lat": row["latitude"], "lng": row["longitude"],
        }

        def build(viewer):
            if viewer and viewer["role"] in ("volunteer", "admin"):
                return payload
            if viewer and viewer["id"] == user["id"]:
                return {k: v for k, v in payload.items() if k not in ("name",)}
            return None

        await hub.broadcast(build)


def latest_rows(max_age):
    return db.fetch_all(
        "SELECT p.user_id, p.role, p.latitude, p.longitude, p.accuracy, p.speed, p.heading, p.route_km, p.distance_from_route_m, "
        "p.recorded_at, u.name, u.phone, r.bib_number, s.name AS section_name, "
        "EXISTS(SELECT 1 FROM geofence_alerts a WHERE a.user_id = p.user_id AND a.status IN ('open','acknowledged')) AS off_route "
        "FROM positions p JOIN users u ON u.id = p.user_id "
        "LEFT JOIN runners r ON r.user_id = p.user_id LEFT JOIN volunteers v ON v.user_id = p.user_id "
        "LEFT JOIN race_route_sections s ON s.id = v.section_id "
        "WHERE p.recorded_at > DATE_SUB(UTC_TIMESTAMP(), INTERVAL %s SECOND) ORDER BY p.recorded_at DESC",
        (max_age,),
    )


@router.post("/positions")
async def post_position(payload: PositionIn, user=Depends(require_user("runner", "volunteer"))):
    try:
        result = await _run(ingest, user, payload)
    except PositionError as exc:
        raise HTTPException(exc.status, {"code": exc.code, "message": exc.message})
    await broadcast_result(user, result)
    return {
        "accepted": result["accepted"], "duplicate": result.get("duplicate", False),
        "distance_from_route_m": result.get("distance_from_route_m"), "route_km": result.get("route_km"),
        "off_route": bool(result.get("row") and result["row"]["off_route"]),
    }


async def _run(fn, *args):
    import asyncio

    return await asyncio.to_thread(fn, *args)


@router.get("/positions/latest")
async def latest(request: Request, max_age: int = Query(config.POSITION_MAX_AGE, ge=5, le=86400), role: str | None = None):
    viewer = optional_user(request)
    rows = await _run(latest_rows, max_age)
    out = [serialize_position(r, viewer) for r in rows if role in (None, r["role"])]
    return {"positions": out, "server_time": iso(datetime.utcnow()), "update_interval": config.GPS_UPDATE_INTERVAL}


@router.get("/positions/me")
async def mine(user=Depends(require_user("runner", "volunteer"))):
    row = await _run(
        db.fetch_one,
        "SELECT latitude, longitude, accuracy, altitude, speed, heading, distance_from_route_m, route_km, recorded_at FROM positions WHERE user_id = %s",
        (user["id"],),
    )
    if not row:
        raise HTTPException(404, "Nema sačuvane pozicije.")
    row["recorded_at"] = iso(row["recorded_at"])
    return row


@router.get("/positions/user/{user_id}")
async def user_latest(user_id: int, user=Depends(require_user("runner", "volunteer", "admin"))):
    if user["role"] == "runner" and user["id"] != user_id:
        raise HTTPException(403, "Nemate dozvolu.")
    rows = await _run(latest_rows, 86400)
    for r in rows:
        if r["user_id"] == user_id:
            return serialize_position(r, user)
    raise HTTPException(404, "Pozicija nije pronađena.")


@router.get("/positions/history/{user_id}")
async def history(user_id: int, limit: int = Query(500, ge=1, le=5000), since_minutes: int = Query(120, ge=1, le=1440),
                  user=Depends(require_user("runner", "volunteer", "admin"))):
    if user["role"] == "runner" and user["id"] != user_id:
        raise HTTPException(403, "Nemate dozvolu.")
    rows = await _run(
        db.fetch_all,
        "SELECT latitude, longitude, accuracy, speed, heading, distance_from_route_m, recorded_at FROM position_history "
        "WHERE user_id = %s AND recorded_at > DATE_SUB(UTC_TIMESTAMP(), INTERVAL %s MINUTE) ORDER BY recorded_at DESC LIMIT %s",
        (user_id, since_minutes, limit),
    )
    rows.reverse()
    for r in rows:
        r["recorded_at"] = iso(r["recorded_at"])
    return {"user_id": user_id, "points": rows}


def compute_stats(user_id, role, category_id):
    rows = db.fetch_all(
        "SELECT latitude, longitude, accuracy, speed, recorded_at FROM position_history "
        "WHERE user_id = %s AND recorded_at > DATE_SUB(UTC_TIMESTAMP(), INTERVAL 12 HOUR) ORDER BY recorded_at",
        (user_id,),
    )
    total = 0.0
    moving = 0.0
    prev = None
    for r in rows:
        if r["accuracy"] is not None and r["accuracy"] > config.MAX_ACCURACY:
            continue
        if prev:
            dt = (r["recorded_at"] - prev["recorded_at"]).total_seconds()
            d = haversine(prev["latitude"], prev["longitude"], r["latitude"], r["longitude"])
            if 0 < dt and d / dt <= config.MAX_RUNNER_SPEED * 1.5 and (r["accuracy"] is None or d > r["accuracy"] * 0.3):
                total += d
                moving += dt
        prev = r
    elapsed = (rows[-1]["recorded_at"] - rows[0]["recorded_at"]).total_seconds() if len(rows) > 1 else 0
    avg_speed = total / moving if moving > 0 else None
    current = db.fetch_one("SELECT speed, route_km FROM positions WHERE user_id = %s", (user_id,)) or {}
    route = store.for_category(category_id) if role == "runner" else store.primary()
    route_total = route.length_m / 1000 if route else None
    eta = remaining = None
    if route_total and current.get("route_km") is not None:
        remaining = max(route_total - current["route_km"], 0)
        if avg_speed and avg_speed > 0.5:
            eta = remaining * 1000 / avg_speed
    return {
        "total_distance_m": round(total, 1),
        "elapsed_s": round(elapsed),
        "moving_s": round(moving),
        "avg_speed_ms": avg_speed,
        "avg_speed_kmh": avg_speed * 3.6 if avg_speed else None,
        "avg_pace_s_per_km": 1000 / avg_speed if avg_speed and avg_speed > 0.3 else None,
        "current_speed_kmh": current["speed"] * 3.6 if current.get("speed") is not None else None,
        "route_km": current.get("route_km"),
        "route_total_km": route_total,
        "remaining_km": remaining,
        "eta_s": eta,
        "points": len(rows),
    }


@router.get("/stats/me")
async def my_stats(user=Depends(require_user("runner", "volunteer"))):
    meta = user_meta(user)
    return await _run(compute_stats, user["id"], user["role"], meta.get("category_id"))


@router.get("/stats/summary")
async def summary(request: Request):
    row = await _run(
        db.fetch_one,
        "SELECT COUNT(*) AS runners_live, AVG(speed) AS avg_speed FROM positions WHERE role = 'runner' "
        "AND recorded_at > DATE_SUB(UTC_TIMESTAMP(), INTERVAL %s SECOND)",
        (config.POSITION_MAX_AGE,),
    )
    vols = await _run(
        db.fetch_one,
        "SELECT COUNT(*) AS n FROM positions WHERE role = 'volunteer' AND recorded_at > DATE_SUB(UTC_TIMESTAMP(), INTERVAL %s SECOND)",
        (config.POSITION_MAX_AGE,),
    )
    avg = row["avg_speed"]
    return {
        "runners_live": row["runners_live"], "volunteers_live": vols["n"],
        "avg_speed_kmh": float(avg) * 3.6 if avg else None,
        "avg_pace_s_per_km": 1000 / float(avg) if avg and avg > 0.3 else None,
    }
