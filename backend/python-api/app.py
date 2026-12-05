import asyncio
import json
import time
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

import config
from routes import geofence, positions
from services import db
from services.auth import origin_allowed, user_from_websocket
from services.geo import store
from services.hub import hub, iso

emergency_state = {}


def emergency_rows():
    return db.fetch_all(
        "SELECT e.id, e.type, e.note, e.latitude, e.longitude, e.status, e.reporter_id, e.assigned_to, e.created_at, e.updated_at, "
        "u.name AS reporter_name, r.bib_number, au.name AS assigned_name FROM emergencies e "
        "LEFT JOIN users u ON u.id = e.reporter_id LEFT JOIN runners r ON r.user_id = e.reporter_id "
        "LEFT JOIN users au ON au.id = e.assigned_to WHERE e.updated_at > DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY)"
    )


async def poll_emergencies():
    first = True
    while True:
        try:
            rows = await asyncio.to_thread(emergency_rows)
            for row in rows:
                key = (row["status"], row["updated_at"], row["assigned_to"])
                previous = emergency_state.get(row["id"])
                emergency_state[row["id"]] = key
                if first or previous == key:
                    continue
                event = "created" if previous is None else "updated"
                payload = {
                    "type": "emergency", "event": event, "id": row["id"], "kind": row["type"], "note": row["note"],
                    "status": row["status"], "lat": row["latitude"], "lng": row["longitude"],
                    "reporter_name": row["reporter_name"], "bib": row["bib_number"],
                    "assigned_name": row["assigned_name"], "created_at": iso(row["created_at"]),
                }

                def build(viewer, payload=payload, reporter=row["reporter_id"]):
                    if viewer and viewer["role"] in ("volunteer", "admin"):
                        return payload
                    if viewer and viewer["id"] == reporter:
                        return {k: v for k, v in payload.items() if k != "reporter_name"}
                    return None

                await hub.broadcast(build)
            first = False
        except Exception as exc:
            print("emergency poll error:", exc)
        await asyncio.sleep(max(1.0, config.GPS_UPDATE_INTERVAL))


async def reload_loop():
    while True:
        await asyncio.sleep(60)
        try:
            await asyncio.to_thread(store.reload)
        except Exception as exc:
            print("route reload error:", exc)


@asynccontextmanager
async def lifespan(app):
    try:
        await asyncio.to_thread(store.reload)
    except Exception as exc:
        print("route load error:", exc)
    tasks = [asyncio.create_task(poll_emergencies()), asyncio.create_task(reload_loop())]
    yield
    for task in tasks:
        task.cancel()


app = FastAPI(title="BeoStride GPS API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "OPTIONS"],
    allow_headers=["Content-Type"],
)


@app.middleware("http")
async def check_origin(request, call_next):
    if request.method not in ("GET", "HEAD", "OPTIONS"):
        origin = request.headers.get("origin")
        if origin and not origin_allowed(origin, request.headers.get("host", "")):
            from fastapi.responses import JSONResponse

            return JSONResponse({"detail": "Nedozvoljeno poreklo zahteva."}, status_code=403)
    return await call_next(request)


app.include_router(positions.router)
app.include_router(geofence.router)


@app.get("/health")
def health():
    return {"status": "ok", "routes": len(store.routes), "clients": hub.count, "geofence_threshold_m": config.GEOFENCE_DISTANCE}


@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    if not origin_allowed(ws.headers.get("origin"), ws.headers.get("host", "")):
        await ws.close(code=4403)
        return
    user = await asyncio.to_thread(user_from_websocket, ws)
    await ws.accept()
    hub.add(ws, user)
    await ws.send_text(json.dumps({"type": "hello", "role": user["role"] if user else "guest", "interval": config.GPS_UPDATE_INTERVAL}))
    last_position = 0.0
    try:
        while True:
            raw = await ws.receive_text()
            if len(raw) > 2000:
                await ws.send_text(json.dumps({"type": "error", "message": "Poruka je prevelika."}))
                continue
            try:
                message = json.loads(raw)
                kind = message.get("type")
            except (ValueError, AttributeError):
                await ws.send_text(json.dumps({"type": "error", "message": "Neispravan JSON."}))
                continue
            if kind == "ping":
                await ws.send_text(json.dumps({"type": "pong"}))
            elif kind == "position":
                if not user:
                    await ws.send_text(json.dumps({"type": "error", "message": "Potrebna je prijava."}))
                    continue
                if time.time() - last_position < config.GPS_UPDATE_INTERVAL * 0.4:
                    continue
                last_position = time.time()
                try:
                    payload = positions.PositionIn(**message.get("data", {}))
                    result = await asyncio.to_thread(positions.ingest, user, payload)
                    await positions.broadcast_result(user, result)
                    await ws.send_text(json.dumps({"type": "ack", "accepted": result["accepted"], "off_route": bool(result.get("row") and result["row"]["off_route"])}))
                except positions.PositionError as exc:
                    await ws.send_text(json.dumps({"type": "error", "code": exc.code, "message": exc.message}))
                except ValueError:
                    await ws.send_text(json.dumps({"type": "error", "code": "bad_position", "message": "Neispravni podaci o poziciji."}))
            else:
                await ws.send_text(json.dumps({"type": "error", "message": "Nepoznata poruka."}))
    except WebSocketDisconnect:
        pass
    finally:
        hub.remove(ws)


if __name__ == "__main__":
    uvicorn.run("app:app", host=config.APP_HOST, port=config.APP_PORT)
