import math, random, re, subprocess, sys, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
WAYPOINTS = [
    (44.8115, 20.4655), (44.8065, 20.4668), (44.8025, 20.4665), (44.8008, 20.4585), (44.8062, 20.4522),
    (44.8035, 20.4478), (44.7972, 20.4418), (44.7905, 20.4318), (44.7868, 20.4205), (44.7885, 20.4105),
    (44.7948, 20.4128), (44.8008, 20.4062), (44.8085, 20.3985), (44.8158, 20.4088), (44.8165, 20.4268),
    (44.8205, 20.4358), (44.8298, 20.4258), (44.8425, 20.4125), (44.8392, 20.4228), (44.8272, 20.4372),
    (44.8172, 20.4428), (44.8152, 20.4525), (44.8195, 20.4508), (44.8248, 20.4528), (44.8268, 20.4648),
    (44.8205, 20.4682), (44.8158, 20.4622), (44.8115, 20.4655),
]

def hav(a, b):
    r = 6371008.8
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    dp, dl = p2 - p1, math.radians(b[1] - a[1])
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))

def densify(points, step=80):
    out = [points[0]]
    for a, b in zip(points, points[1:]):
        n = max(1, int(hav(a, b) // step))
        for i in range(1, n + 1):
            out.append((a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n))
    return out

line = densify(WAYPOINTS)
total_m = sum(hav(a, b) for a, b in zip(line, line[1:]))
total_km = round(total_m / 1000, 3)
geojson = json.dumps({
    "type": "FeatureCollection",
    "features": [{"type": "Feature", "properties": {"name": "Demo staza"},
                  "geometry": {"type": "LineString", "coordinates": [[round(lng, 6), round(lat, 6)] for lat, lng in line]}}]
}, separators=(",", ":"))

def q(v):
    if v is None:
        return "NULL"
    if isinstance(v, (int, float)):
        return str(v)
    return "'" + str(v).replace("\\", "\\\\").replace("'", "''") + "'"

def php_hash(pw):
    code = "echo password_hash($argv[1], PASSWORD_DEFAULT);"
    return subprocess.check_output(["php", "-r", code, pw]).decode()

hashes = {"admin": php_hash("admin123"), "runner": php_hash("trkac123"), "volunteer": php_hash("volonter123")}

runner_rows = [
    ("Nikola Jovanović", "AK Dunav", "M", 1998, "Beograd", 284), ("Ana Petrović", "AK Košutnjak", "Z", 1999, "Beograd", 305),
    ("Stefan Ilić", "Rekreativac", "M", 1991, "Novi Sad", 331), ("Milica Đorđević", "AK Dunav", "Z", 1990, "Beograd", 318),
    ("Luka Marković", "TK Zemun", "M", 2000, "Zemun", 262), ("Jelena Stanković", "Rekreativac", "Z", 1982, "Beograd", 372),
    ("Marko Nikolić", "TK Zemun", "M", 1984, "Zemun", 346), ("Teodora Pavlović", "AK Košutnjak", "Z", 2001, "Beograd", 297),
    ("Vuk Simić", "Rekreativac", "M", 1997, "Beograd", 358), ("Sara Kostić", "AK Dunav", "Z", 1993, "Pančevo", 339),
    ("Filip Todorović", "Rekreativac", "M", 1992, "Beograd", 365), ("Ivana Ristić", "TK Zemun", "Z", 1985, "Zemun", 401),
    ("Uroš Lazić", "AK Košutnjak", "M", 1974, "Beograd", 389), ("Katarina Mitić", "Rekreativac", "Z", 2002, "Beograd", 322),
]
bibs = [101, 102, 117, 124, 133, 148, 156, 171, 189, 203, 217, 230, 244, 258]
volunteer_rows = [
    ("Dunja Vasić", "060 111 2201"), ("Ognjen Savić", "060 111 2202"), ("Mina Perić", "060 111 2203"),
    ("Aleksa Đurić", "060 111 2204"), ("Tamara Bogdanović", "060 111 2205"), ("Pavle Živković", "060 111 2206"),
    ("Nina Obradović", "060 111 2207"),
]

out = []
w = out.append
w("SET NAMES utf8mb4;\nUSE beostride;\nSET FOREIGN_KEY_CHECKS = 0;")
w("-- DEMONSTRACIONI PODACI: sve ispod su izmišljeni probni podaci, nisu zvanične informacije o trci.")
w("TRUNCATE emergency_history; TRUNCATE emergencies; TRUNCATE geofence_alerts; TRUNCATE position_history; TRUNCATE positions;")
for t in ["posts", "sponsors", "race_results", "race_schedule", "volunteers", "runners", "race_categories",
          "race_route_sections", "race_routes", "race_info", "sessions", "rate_limits", "contact_messages", "users"]:
    w(f"DELETE FROM {t};")
w("ALTER TABLE users AUTO_INCREMENT = 1;")

users = [("Admin Tim", "admin@beostride.rs", hashes["admin"], "admin", None)]
for i, (name, *_rest) in enumerate(runner_rows):
    email = "trkac@beostride.rs" if i == 0 else f"trkac{i + 1}@beostride.rs"
    users.append((name, email, hashes["runner"], "runner", None))
for i, (name, phone) in enumerate(volunteer_rows):
    email = "volonter@beostride.rs" if i == 0 else f"volonter{i + 1}@beostride.rs"
    users.append((name, email, hashes["volunteer"], "volunteer", phone))
w("INSERT INTO users (id,name,email,password_hash,role,phone) VALUES")
w(",\n".join(f"({i + 1},{q(n)},{q(e)},{q(h)},{q(r)},{q(p)})" for i, (n, e, h, r, p) in enumerate(users)) + ";")

info = {
    "demo_data": "1",
    "name": "BeoStride Beogradski maraton",
    "short_name": "BeoStride",
    "edition": "2027",
    "date": "2027-04-18",
    "date_confirmed": "1",
    "start_time": "09:00",
    "location": "Beograd, Srbija",
    "start_place": "Dom Narodne skupštine",
    "finish_place": "Dom Narodne skupštine",
    "tagline": "Beograd trči. Vi ste na mapi.",
    "intro": "Maraton kroz srce Beograda: preko Save, pored Ade Ciganlije i duž zemunskog keja. Pratite svaku deonicu uživo.",
    "about": "BeoStride maraton vodi kroz centar Beograda, preko Save, pored Ade Ciganlije i duž zemunskog keja.\n\nSvaki trkač nosi svoju priču, a svaki volonter na deonici deo odgovornosti. Zato smo ceo događaj povezali jednom mapom: trkači se prate uživo, volonteri znaju ko im stiže, a gledaoci mogu da pronađu svoje favorite na stazi.",
    "contact_email": "info@beostride.rs",
    "contact_phone": "+381 11 000 0000",
    "contact_address": "Trg Nikole Pašića 1, 11000 Beograd",
    "social_instagram": "",
    "social_facebook": "",
    "social_youtube": "",
    "hero_image": "/images/hero.jpg",
    "registration_open": "1",
}
w("INSERT INTO race_info (info_key,info_value) VALUES")
w(",\n".join(f"({q(k)},{q(v)})" for k, v in info.items()) + ";")

w("INSERT INTO race_routes (id,slug,name,distance_km,geojson,is_primary,is_demo) VALUES")
w(f"(1,'glavna-staza','Glavna staza (demo)',{total_km},{q(geojson)},1,1);")

names = [("Start i Slavija", 0.0, 0.18), ("Savski kej", 0.18, 0.34), ("Ada Ciganlija", 0.34, 0.5),
         ("Novi Beograd", 0.5, 0.66), ("Ušće i Zemun", 0.66, 0.84), ("Dorćol i cilj", 0.84, 1.0)]
w("INSERT INTO race_route_sections (id,route_id,name,start_km,end_km,sort_order) VALUES")
rows = []
for i, (n, a, b) in enumerate(names):
    rows.append(f"({i + 1},1,{q(n)},{round(total_km * a, 3)},{round(total_km * b, 3)},{i + 1})")
w(",\n".join(rows) + ";")

cats = [
    ("maraton", "Maraton", 42.195, "Klasična distanca od 42,195 km kroz ceo grad.", "09:00:00"),
    ("polumaraton", "Polumaraton", 21.0975, "Polovina maratona za one koji žele ozbiljan izazov.", "09:15:00"),
    ("10k", "Trka na 10 km", 10.0, "Brza i prijatna distanca, idealna za početak takmičarske sezone.", "10:00:00"),
    ("5k", "Fun Run 5 km", 5.0, "Rekreativna trka za porodice, prijatelje i početnike.", "10:30:00"),
]
w("INSERT INTO race_categories (id,slug,name,distance_km,description,start_time,sort_order) VALUES")
w(",\n".join(f"({i + 1},{q(s)},{q(n)},{d},{q(de)},{q(t)},{i + 1})" for i, (s, n, d, de, t) in enumerate(cats)) + ";")

sched = [
    ("2027-04-17", "10:00", "Otvaranje sajma maratona", "Sajam Beograd", "Preuzimanje startnih paketa i sajam sportske opreme"),
    ("2027-04-17", "18:00", "Zatvaranje sajma", "Sajam Beograd", None),
    ("2027-04-18", "07:00", "Otvaranje startne zone", "Dom Narodne skupštine", None),
    ("2027-04-18", "08:30", "Zajedničko zagrevanje", "Startna zona", None),
    ("2027-04-18", "09:00", "Start maratona", "Dom Narodne skupštine", None),
    ("2027-04-18", "09:15", "Start polumaratona", "Dom Narodne skupštine", None),
    ("2027-04-18", "10:00", "Start trke na 10 km", "Dom Narodne skupštine", None),
    ("2027-04-18", "10:30", "Start Fun Run-a 5 km", "Dom Narodne skupštine", None),
    ("2027-04-18", "15:00", "Zatvaranje staze", "Cilj", None),
    ("2027-04-18", "15:30", "Proglašenje pobednika", "Bina kod cilja", None),
]
w("INSERT INTO race_schedule (event_date,start_time,title,place,description,sort_order) VALUES")
w(",\n".join(f"({q(d)},{q(t)},{q(ti)},{q(p)},{q(de)},{i + 1})" for i, (d, t, ti, p, de) in enumerate(sched)) + ";")

random.seed(2026)
male = ["Dejan Radić", "Bojan Tasić", "Igor Milošević", "Nenad Savić", "Petar Mijatović", "Zoran Blagojević", "Darko Janković",
        "Aleksandar Kovačević", "Miloš Stojanović", "Vladimir Đukić", "Goran Popović", "Branko Lukić"]
female = ["Marija Lukić", "Sanja Vuković", "Dragana Cvetković", "Tijana Ilić", "Milena Božović", "Jovana Marinković",
          "Nataša Petković", "Ivana Matić", "Biljana Tomić", "Andrea Kostić", "Vesna Nedeljković", "Dunja Šaranović"]
clubs = ["AK Dunav", "AK Košutnjak", "TK Zemun", "Rekreativac", "AK Crvena zvezda", "AK Partizan"]
w("INSERT INTO race_results (edition_year,category_id,place,runner_name,gender,club,finish_time_sec,is_demo) VALUES")
rr = []
for gender, pool, base in (("M", male, 8387), ("Z", female, 9672)):
    t = base
    for i, n in enumerate(pool):
        t += random.randint(120, 420)
        rr.append(f"(2026,1,{i + 1},{q(n)},{q(gender)},{q(random.choice(clubs))},{t},1)")
w(",\n".join(rr) + ";")

w("INSERT INTO runners (id,user_id,bib_number,category_id,club,gender,birth_year,city,status,best_pace_sec) VALUES")
rr = []
for i, (name, club, g, by, city, pace) in enumerate(runner_rows):
    rr.append(f"({i + 1},{i + 2},{bibs[i]},1,{q(club)},{q(g)},{by},{q(city)},'confirmed',{pace})")
w(",\n".join(rr) + ";")

w("INSERT INTO volunteers (id,user_id,section_id,phone) VALUES")
w(",\n".join(f"({i + 1},{i + 16},{min(i + 1, 6)},{q(p)})" for i, (n, p) in enumerate(volunteer_rows)) + ";")

posts = [
    ("prijave-za-maraton-su-otvorene", "Prijave za maraton su otvorene",
     "Registrujte nalog, izaberite distancu i dobijte svoj startni broj.",
     "Prijave za sve četiri distance su otvorene. Registracija traje manje od dva minuta: napravite nalog, izaberite kategoriju i startni broj dobijate automatski.\n\nNakon prijave, u aplikaciji možete uključiti praćenje uživo, tako da vas porodica i prijatelji pronađu na mapi od starta do cilja.",
     "/images/cover-training.jpg", "2026-12-01 10:00:00"),
    ("pracenje-trkaca-uzivo", "Kako funkcioniše praćenje trkača uživo",
     "Telefon šalje GPS poziciju, a mapa se osvežava u realnom vremenu.",
     "Praćenje uživo koristi GPS vašeg telefona. Pozicija se šalje samo dok je praćenje uključeno, a gosti na javnoj mapi vide trkače bez ličnih podataka.\n\nAko trkač izađe sa zvanične staze, volonteri na deonici dobijaju obaveštenje. Isto tako, hitan poziv sa lokacijom stiže do svih volontera i organizatora.",
     "/images/cover-route.jpg", "2026-12-02 12:00:00"),
    ("volonteri-traze-se", "Tražimo volontere za deonice",
     "Svaka deonica staze ima svog koordinatora. Pridružite se timu.",
     "Volonteri su srce svake trke. Prijavite se kroz formular za registraciju, a organizatori će vam dodeliti deonicu staze.\n\nNa dan trke vidite druge volontere, trkače u blizini i sva obaveštenja o hitnim slučajevima.",
     "/images/cover-volunteers.jpg", "2026-12-03 09:00:00"),
]
w("INSERT INTO posts (slug,title,excerpt,body,cover_image,author_id,status,published_at) VALUES")
w(",\n".join(f"({q(s)},{q(t)},{q(e)},{q(b)},{q(c)},1,'published',{q(d)})" for s, t, e, b, c, d in posts) + ";")

w("INSERT INTO emergencies (id,reporter_id,type,note,latitude,longitude,status,assigned_to,created_at,closed_at) VALUES")
w("(1,21,'Povreda','Demo: trkač sa povredom skočnog zgloba, ekipa je preuzela.',44.8175,20.4455,'closed',22,'2026-12-01 09:35:00','2026-12-01 09:52:00');")
w("INSERT INTO emergency_history (emergency_id,actor_id,action,from_status,to_status,note,created_at) VALUES")
w("(1,21,'created',NULL,'sent',NULL,'2026-12-01 09:35:00'),(1,22,'status_change','sent','claimed',NULL,'2026-12-01 09:38:00'),(1,22,'status_change','claimed','closed',NULL,'2026-12-01 09:52:00');")
w("SET FOREIGN_KEY_CHECKS = 1;")

(ROOT / "database" / "seed.sql").write_text("\n".join(out) + "\n", encoding="utf-8")
print("route km", total_km, "points", len(line))
