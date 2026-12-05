import hashlib
import re

from fastapi import HTTPException, Request, WebSocket

import config
from services import db

TOKEN_RE = re.compile(r"^[a-f0-9]{64}$")


def user_from_token(token):
    if not token or not TOKEN_RE.match(token):
        return None
    return db.fetch_one(
        "SELECT u.id, u.name, u.email, u.role, u.phone FROM sessions s JOIN users u ON u.id = s.user_id "
        "WHERE s.token_hash = %s AND s.expires_at > UTC_TIMESTAMP()",
        (hashlib.sha256(token.encode()).hexdigest(),),
    )


def optional_user(request: Request):
    return user_from_token(request.cookies.get(config.SESSION_COOKIE))


def require_user(*roles):
    def dependency(request: Request):
        user = optional_user(request)
        if not user:
            raise HTTPException(401, "Potrebna je prijava.")
        if roles and user["role"] not in roles:
            raise HTTPException(403, "Nemate dozvolu za ovu radnju.")
        return user

    return dependency


def user_from_websocket(ws: WebSocket):
    return user_from_token(ws.cookies.get(config.SESSION_COOKIE))


def origin_allowed(origin, host):
    if not origin:
        return True
    if origin in config.CORS_ORIGINS:
        return True
    return origin.split("://", 1)[-1] == host
