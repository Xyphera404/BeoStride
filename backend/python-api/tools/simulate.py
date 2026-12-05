
import argparse
import math
import time
import sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from services import db

OFFROUTE_TARGET = 0.0012
OFFROUTE_STEP = 0.00015
MAX_REPORTED_SPEED = 100


def haversine(a, b):
    r = 6371008.8
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    h = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(b[1] - a[1]) / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def build_path(coords):
    path = [(c[1], c[0]) for c in coords]
    cum = [0.0]
    for a, b in zip(path, path[1:]):
        cum.append(cum[-1] + haversine(a, b))
    return path, cum


def point_at(path, cum, meters):
    total = cum[-1]
    meters %= total
    for i in range(1, len(cum)):
        if meters <= cum[i]:
            seg = cum[i] - cum[i - 1]
            t = (meters - cum[i - 1]) / seg if seg else 0
            a, b = path[i - 1], path[i]
            return a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
    return path[-1]


def send(client, url, body):
    try:
        r = client.post(url, json=body)
        return r.status_code, r.text
    except httpx.HTTPError as exc:
        return 0, str(exc)


def delete_positions():
    conn = db.connect()
    try:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM positions")
            cur.execute("DELETE FROM position_history")
            cur.execute("DELETE FROM geofence_alerts")

        print("Uspešno obrisani GPS podaci.")
    except Exception as exc:
        print(f"Greška prilikom brisanja: {exc}")
        raise SystemExit(1)
    finally:
        conn.close()


def main():
    ap = argparse.ArgumentParser(description="Simulira GPS pozicije demo trkača i volontera, svi se šalju istovremeno.")
    ap.add_argument("--php", default="http://127.0.0.1:8000")
    ap.add_argument("--gps", default="http://127.0.0.1:8001")
    ap.add_argument("--speedup", type=float, default=3.0, help="ubrzanje, bilo koja vrednost veća od 0")
    ap.add_argument("--interval", type=float, default=2.0, help="razmak slanja u sekundama")
    ap.add_argument("--offroute", type=int, default=3, help="indeks trkača (od 1) koji povremeno izlazi sa rute, 0 isključuje")
    ap.add_argument("--spread", action="store_true", help="trkači kreću raspoređeni po ruti umesto sa starta")
    ap.add_argument("--duration", type=float, default=0, help="sekunde, 0 = beskonačno")
    ap.add_argument("--delete", action="store_true", help="briše sve GPS pozicije, istoriju i geofence upozorenja")

    args = ap.parse_args()

    if args.delete:
        delete_positions()
        return

    if args.speedup <= 0 or args.interval <= 0:
        raise SystemExit("--speedup i --interval moraju biti veći od 0")

    route = httpx.get(f"{args.php}/race/route.php").json()["data"][0]
    path, cum = build_path(route["geojson"]["features"][0]["geometry"]["coordinates"])

    actors = []

    for i in range(1, 15):
        email = "trkac@beostride.rs" if i == 1 else f"trkac{i}@beostride.rs"
        actors.append(("runner", i, email, "trkac123", 250 + i * 9, cum[-1] * (i / 16) if args.spread else 0.0))

    for i in range(1, 8):
        email = "volonter@beostride.rs" if i == 1 else f"volonter{i}@beostride.rs"
        actors.append(("volunteer", i, email, "volonter123", 0, cum[-1] * ((i - 0.5) / 7)))

    clients = []

    for role, idx, email, pw, pace, start in actors:
        client = httpx.Client(timeout=10)
        r = client.post(f"{args.php}/auth/login.php", json={"email": email, "password": pw})

        if r.status_code != 200:
            print("login failed", email, r.status_code, r.text[:120])
            continue

        clients.append({
            "client": client,
            "role": role,
            "idx": idx,
            "pace": pace,
            "meters": start,
            "email": email,
            "off": 0.0
        })

    if not clients:
        raise SystemExit("nijedan korisnik nije prijavljen")

    print(f"prijavljeno {len(clients)} korisnika, ruta {route['distance_km']} km, ubrzanje {args.speedup:g}x, slanje paralelno")

    reported = set()
    gps_url = f"{args.gps}/positions"
    began = time.time()
    last = began
    next_tick = began

    with ThreadPoolExecutor(max_workers=len(clients)) as pool:
        while args.duration == 0 or time.time() - began < args.duration:
            now = time.time()
            dt = now - last
            last = now
            jobs = []

            for c in clients:
                if c["role"] == "runner":
                    c["meters"] += (1000 / c["pace"]) * dt * args.speedup

                lat, lng = point_at(path, cum, c["meters"])

                if c["role"] == "runner" and c["idx"] == args.offroute:
                    want = OFFROUTE_TARGET if int((now - began) // 40) % 2 == 1 else 0.0
                    c["off"] += max(-OFFROUTE_STEP, min(OFFROUTE_STEP, want - c["off"]))
                    lat += c["off"]

                speed = min(MAX_REPORTED_SPEED, (1000 / c["pace"]) * args.speedup) if c["pace"] else 0

                body = {
                    "latitude": lat,
                    "longitude": lng,
                    "accuracy": 8,
                    "speed": speed,
                    "simulated": True
                }

                jobs.append((c, pool.submit(send, c["client"], gps_url, body)))

            for c, job in jobs:
                status, text = job.result()

                if status != 200:
                    key = (c["email"], status)

                    if key not in reported:
                        reported.add(key)
                        print(c["email"], status, text[:160])

                        if "unrealistic_jump" in text:
                            print("Uključite ALLOW_SIMULATION=1 u backend/python-api/.env (i APP_ENV=development), pa restartujte GPS API.")

            next_tick += args.interval
            pause = next_tick - time.time()

            if pause > 0:
                time.sleep(pause)
            else:
                next_tick = time.time()


if __name__ == "__main__":
    main()
