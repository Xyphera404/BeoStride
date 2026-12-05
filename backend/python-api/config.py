import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).parent / ".env")


def _float(name, default):
    return float(os.getenv(name, default))


APP_HOST = os.getenv("APP_HOST", "127.0.0.1")
APP_PORT = int(os.getenv("APP_PORT", "8001"))
DB = {
    "host": os.getenv("DB_HOST", "127.0.0.1"),
    "port": int(os.getenv("DB_PORT", "3306")),
    "database": os.getenv("DB_NAME", "beostride"),
    "user": os.getenv("DB_USER", "beostride"),
    "password": os.getenv("DB_PASSWORD", ""),
}
PHP_API_URL = os.getenv("PHP_API_URL", "http://127.0.0.1:8000")
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ALLOWED_ORIGINS", "http://localhost:5173").split(",") if o.strip()]
SESSION_COOKIE = os.getenv("SESSION_COOKIE", "beostride_session")
GPS_UPDATE_INTERVAL = _float("GPS_UPDATE_INTERVAL", 2)
GEOFENCE_DISTANCE = _float("GEOFENCE_DISTANCE", 50)
GEOFENCE_RETURN_FACTOR = _float("GEOFENCE_RETURN_FACTOR", 0.6)
GEOFENCE_CONSECUTIVE = int(os.getenv("GEOFENCE_CONSECUTIVE", "2"))
MAX_ACCURACY = _float("MAX_ACCURACY", 100)
MAX_RUNNER_SPEED = _float("MAX_RUNNER_SPEED", 12)
MAX_VOLUNTEER_SPEED = 40.0
APP_ENV = os.getenv("APP_ENV", "development").strip().lower()
ALLOW_SIMULATION = os.getenv("ALLOW_SIMULATION", "0" if APP_ENV == "production" else "1").strip() == "1"
POSITION_MAX_AGE = int(os.getenv("POSITION_MAX_AGE", "300"))
OPAQUE_SALT = os.getenv("OPAQUE_SALT", "beostride-public-key-salt")
