import json
import math
import threading
import time

from pyproj import Transformer
from shapely.geometry import LineString, Point

from services import db

_to_metric = Transformer.from_crs("EPSG:4326", "EPSG:32634", always_xy=True)
EARTH_RADIUS = 6371008.8


def haversine(lat1, lng1, lat2, lng2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lng2 - lng1)
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * EARTH_RADIUS * math.asin(math.sqrt(h))


class Route:
    def __init__(self, row):
        self.id = row["id"]
        self.name = row["name"]
        self.is_primary = bool(row["is_primary"])
        geo = json.loads(row["geojson"])
        if geo.get("type") == "FeatureCollection":
            geo = geo["features"][0]["geometry"]
        elif geo.get("type") == "Feature":
            geo = geo["geometry"]
        coords = [(c[0], c[1]) for c in geo["coordinates"]]
        self.coords = coords
        xs, ys = _to_metric.transform([c[0] for c in coords], [c[1] for c in coords])
        self.line = LineString(list(zip(xs, ys)))
        self.length_m = self.line.length

    def measure(self, lat, lng):
        x, y = _to_metric.transform(lng, lat)
        point = Point(x, y)
        return self.line.distance(point), self.line.project(point)


class RouteStore:
    def __init__(self):
        self.routes = {}
        self.category_route = {}
        self.primary_id = None
        self.loaded_at = 0
        self.lock = threading.Lock()

    def reload(self):
        rows = db.fetch_all("SELECT id, name, geojson, is_primary FROM race_routes")
        routes = {}
        for row in rows:
            try:
                routes[row["id"]] = Route(row)
            except (KeyError, ValueError, TypeError, IndexError):
                continue
        categories = {r["id"]: r["route_id"] for r in db.fetch_all("SELECT id, route_id FROM race_categories")}
        with self.lock:
            self.routes = routes
            self.category_route = categories
            self.primary_id = next((r.id for r in routes.values() if r.is_primary), next(iter(routes), None))
            self.loaded_at = time.time()
        return len(routes)

    def for_category(self, category_id):
        with self.lock:
            route_id = self.category_route.get(category_id) or self.primary_id
            return self.routes.get(route_id)

    def primary(self):
        with self.lock:
            return self.routes.get(self.primary_id)


store = RouteStore()
