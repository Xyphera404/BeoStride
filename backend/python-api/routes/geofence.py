import threading
import time

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

import config
from services import db
from services.auth import require_user
from services.geo import store
from services.hub import iso

router = APIRouter(prefix="/geofence", tags=["geofence"])

_state = {}
_state_lock = threading.Lock()
_loaded = False


def _load_open_alerts():
    global _loaded
    rows = db.fetch_all("SELECT id, user_id, max_distance_m FROM geofence_alerts WHERE status IN ('open','acknowledged')")
    with _state_lock:
        for row in rows:
            _state[row["user_id"]] = {"alert_id": row["id"], "max": row["max_distance_m"], "outside": config.GEOFENCE_CONSECUTIVE, "inside": 0}
    _loaded = True


def evaluate(user_id, route, lat, lng, distance_m, recorded_at):
    if not _loaded:
        _load_open_alerts()
    threshold = config.GEOFENCE_DISTANCE
    event = None
    with _state_lock:
        st = _state.setdefault(user_id, {"alert_id": None, "max": 0.0, "outside": 0, "inside": 0})
        if distance_m > threshold:
            st["outside"] += 1
            st["inside"] = 0
        elif distance_m <= threshold * config.GEOFENCE_RETURN_FACTOR:
            st["inside"] += 1
            st["outside"] = 0
        if st["alert_id"] is None:
            if st["outside"] >= config.GEOFENCE_CONSECUTIVE:
                alert_id = db.execute(
                    "INSERT INTO geofence_alerts (user_id, route_id, distance_m, max_distance_m, threshold_m, latitude, longitude, started_at) "
                    "VALUES (%s,%s,%s,%s,%s,%s,%s,%s)",
                    (user_id, route.id, distance_m, distance_m, threshold, lat, lng, recorded_at),
                )
                st.update(alert_id=alert_id, max=distance_m)
                event = {"event": "left_route", "alert_id": alert_id, "distance_m": round(distance_m, 1)}
        else:
            if distance_m > st["max"]:
                st["max"] = distance_m
                db.execute("UPDATE geofence_alerts SET max_distance_m = %s WHERE id = %s", (distance_m, st["alert_id"]))
            if st["inside"] >= config.GEOFENCE_CONSECUTIVE:
                db.execute(
                    "UPDATE geofence_alerts SET status = 'resolved', resolved_at = %s WHERE id = %s",
                    (recorded_at, st["alert_id"]),
                )
                event = {"event": "returned", "alert_id": st["alert_id"], "distance_m": round(distance_m, 1)}
                st.update(alert_id=None, max=0.0, outside=0, inside=0)
    return event


def is_off_route(user_id):
    with _state_lock:
        st = _state.get(user_id)
        return bool(st and st["alert_id"])


class Config(BaseModel):
    distance_m: float


@router.get("/config")
def get_config(user=Depends(require_user("volunteer", "admin"))):
    return {
        "threshold_m": config.GEOFENCE_DISTANCE,
        "return_factor": config.GEOFENCE_RETURN_FACTOR,
        "consecutive": config.GEOFENCE_CONSECUTIVE,
        "routes_loaded": len(store.routes),
    }


@router.put("/config")
def set_config(body: Config, user=Depends(require_user("admin"))):
    if not 5 <= body.distance_m <= 2000:
        raise HTTPException(422, "Prag mora biti između 5 i 2000 metara.")
    config.GEOFENCE_DISTANCE = body.distance_m
    return {"threshold_m": config.GEOFENCE_DISTANCE}


@router.post("/reload")
def reload_routes(user=Depends(require_user("admin"))):
    return {"routes_loaded": store.reload()}


@router.get("/alerts")
def alerts(status: str = "active", user=Depends(require_user("volunteer", "admin"))):
    where = "a.status IN ('open','acknowledged')" if status == "active" else "1=1"
    rows = db.fetch_all(
        "SELECT a.id, a.user_id, u.name, r.bib_number, a.status, a.distance_m, a.max_distance_m, a.threshold_m, "
        "a.latitude, a.longitude, a.started_at, a.resolved_at FROM geofence_alerts a "
        "JOIN users u ON u.id = a.user_id LEFT JOIN runners r ON r.user_id = a.user_id "
        f"WHERE {where} ORDER BY a.started_at DESC LIMIT 100"
    )
    for row in rows:
        row["started_at"] = iso(row["started_at"])
        row["resolved_at"] = iso(row["resolved_at"])
    return rows


@router.post("/alerts/{alert_id}/ack")
def acknowledge(alert_id: int, user=Depends(require_user("volunteer", "admin"))):
    row = db.fetch_one("SELECT status FROM geofence_alerts WHERE id = %s", (alert_id,))
    if not row:
        raise HTTPException(404, "Upozorenje nije pronađeno.")
    if row["status"] == "open":
        db.execute(
            "UPDATE geofence_alerts SET status = 'acknowledged', acknowledged_by = %s, acknowledged_at = UTC_TIMESTAMP() WHERE id = %s",
            (user["id"], alert_id),
        )
    return {"id": alert_id, "status": "acknowledged" if row["status"] == "open" else row["status"]}
