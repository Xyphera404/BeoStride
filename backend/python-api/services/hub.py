import asyncio
import hashlib
import json

import config


def opaque_key(user_id):
    return hashlib.sha256(f"{config.OPAQUE_SALT}:{user_id}".encode()).hexdigest()[:12]


def iso(value):
    if value is None:
        return None
    return value.strftime("%Y-%m-%dT%H:%M:%S.") + f"{value.microsecond // 1000:03d}Z"


def serialize_position(row, viewer):
    role = viewer["role"] if viewer else "guest"
    is_self = bool(viewer) and viewer["id"] == row["user_id"]
    out = {
        "key": opaque_key(row["user_id"]),
        "role": row["role"],
        "is_self": is_self,
        "lat": row["latitude"],
        "lng": row["longitude"],
        "accuracy": row.get("accuracy"),
        "speed": row.get("speed"),
        "heading": row.get("heading"),
        "route_km": row.get("route_km"),
        "recorded_at": iso(row["recorded_at"]),
    }
    if row["role"] == "runner":
        out["bib"] = row.get("bib_number")
        out["off_route"] = bool(row.get("off_route"))
    else:
        out["section"] = row.get("section_name")
    if is_self or role in ("volunteer", "admin"):
        out["name"] = row.get("name")
        out["user_id"] = row["user_id"]
    if role in ("volunteer", "admin") and row["role"] == "volunteer":
        out["phone"] = row.get("phone")
    if is_self:
        out["distance_from_route_m"] = row.get("distance_from_route_m")
    return out


class Hub:
    def __init__(self):
        self.clients = {}
        self.last_sent = {}

    def add(self, ws, user):
        self.clients[ws] = user

    def remove(self, ws):
        self.clients.pop(ws, None)

    async def _send(self, ws, payload):
        try:
            await asyncio.wait_for(ws.send_text(payload), timeout=3)
        except Exception:
            self.remove(ws)

    async def broadcast(self, builder):
        sends = []
        for ws, viewer in list(self.clients.items()):
            message = builder(viewer)
            if message is not None:
                sends.append(self._send(ws, json.dumps(message, ensure_ascii=False)))
        if sends:
            await asyncio.gather(*sends)

    @property
    def count(self):
        return len(self.clients)


hub = Hub()
