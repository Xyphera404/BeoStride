# Struktura projekta i smernice za doprinos

Ovaj dokument opisuje strukturu projekta, namenu pojedinih fajlova i način rada sa razvojnim i Docker okruženjem. Pokretanje u razvojnom okruženju opisano je u [README.md](README.md), a postavljanje na server pomoću Dockera u [README-DOCKER.md](README-DOCKER.md).

## Struktura

```text
beostride/
├── database/
│   ├── schema.sql                # Kreiranje 19 tabela: users, sessions, rate_limits, race_info, race_routes, race_route_sections, race_categories, race_schedule, race_results, sponsors, runners, volunteers, positions, position_history, emergencies, emergency_history, geofence_alerts, posts, contact_messages
│   ├── seed.sql                  # Demo podaci (nalozi, trkači, volonteri, probna ruta, informacije, satnica, rezultati, vesti)
│   ├── migrations/
│   │   └── 001_upgrade_existing_database.sql  # Dodaje tabele koje nedostaju u postojećoj bazi
│   └── tools/
│       └── generate_seed.py      # Generisanje seed.sql (potreban php zbog heševa lozinki)
│
├── backend/
│   ├── php/
│   │   ├── .env.example          # Primer podešavanja baze i CORS-a
│   │   ├── config/
│   │   │   ├── db.php            # Konekcija na MariaDB (PDO)
│   │   │   └── bootstrap.php     # Zaglavlja, CORS, sesije, CSRF, JSON odgovori, rate limiting
│   │   ├── lib/
│   │   │   └── queries.php       # Zajednički upiti i pomoćne funkcije
│   │   ├── auth/
│   │   │   ├── login.php         # Prijava i provera lozinke (hash)
│   │   │   ├── register.php     # Registracija korisnika (trkač / volonter)
│   │   │   ├── logout.php        # Odjava i brisanje sesije
│   │   │   └── session.php       # Provera uloge i sesije, CSRF token
│   │   ├── race/
│   │   │   ├── info.php          # Javne informacije: trka, distance, satnica, rezultati, sponzori
│   │   │   ├── route.php         # Podaci o ruti i deonicama
│   │   │   ├── posts.php         # Javno čitanje objavljenih vesti (lista i pojedinačni post)
│   │   │   └── contact.php       # Obrada kontakt forme (honeypot, rate limiting)
│   │   ├── runner/
│   │   │   └── stats.php         # Lični prosek (tempo/brzina) i poređenje sa ostalima
│   │   ├── volunteer/
│   │   │   └── off_route.php     # Pregled trkača koji su izašli sa rute
│   │   ├── emergency/
│   │   │   ├── create.php        # Slanje hitnog poziva (trkač / volonter)
│   │   │   ├── update.php       # Promena statusa (poslat / preuzet / zatvoren)
│   │   │   └── list.php          # Pregled aktivnih i ranijih poziva
│   │   └── admin/
│   │       ├── stats.php         # Brojači za admin pregled
│   │       ├── users.php         # CRUD korisnika i dodela uloga
│   │       ├── runners.php       # Evidencija trkača i startni brojevi
│   │       ├── volunteers.php    # Evidencija volontera, deonice, kontakt
│   │       ├── race_info.php     # Termini, tekstovi, distance, satnica, rezultati, sponzori
│   │       ├── route.php         # Unos i izmena rute i deonica
│   │       ├── posts.php         # CRUD vesti: nova, izmena, brisanje, nacrt/objavljeno
│   │       └── messages.php      # Poruke iz kontakt forme
│   │
│   └── python-api/
│       ├── app.py                # Glavni entrypoint GPS servisa (FastAPI + WebSocket)
│       ├── config.py             # Podešavanja iz okruženja
│       ├── requirements.txt      # Python zavisnosti
│       ├── .env.example          # Primer promenljivih okruženja
│       ├── routes/
│       │   ├── positions.py      # Prijem i čitanje GPS pozicija uživo, istorija, statistika
│       │   └── geofence.py       # Detekcija izlaska sa rute i povratka, alarmi
│       ├── services/
│       │   ├── auth.py           # Provera sesije za REST i WebSocket
│       │   ├── db.py             # Konekcija na bazu
│       │   ├── geo.py            # Računanje udaljenosti od rute (Shapely / pyproj)
│       │   └── hub.py            # WebSocket hub, filtriranje po ulozi
│       └── tools/
│           └── simulate.py       # Simulacija trkača za testiranje, ubrzanje bez ograničenja (--speedup)
│
├── public/
│   ├── favicon.svg               # Favicon (novi logo: plavi kvadrat sa limeta stazom)
│   └── images/                   # Naslovne slike za vesti (cover-*.jpg)
│
├── src/
│   ├── components/
│   │   ├── Navbar.jsx            # Navigacija: desktop u jednom redu, na telefonu pun meni (Prijava/Registracija na vrhu)
│   │   ├── Footer.jsx            # Podnožje sajta
│   │   ├── Logo.jsx              # Logo (SVG), isti kao favicon
│   │   ├── ProtectedRoute.jsx    # Zaštita ruta prema ulozi (runner, volunteer, admin)
│   │   ├── LiveMap.jsx           # Mapa (Leaflet): ruta, trkači, volonteri, hitni pozivi; zumiranje točkićem miša
│   │   ├── TrackingPanel.jsx     # Status GPS praćenja i dozvole za lokaciju (prikazuju se samo stavke koje nisu u redu)
│   │   ├── EmergencyButton.jsx   # Brzo slanje hitnog poziva sa lokacijom
│   │   ├── PostCard.jsx          # Kartica vesti (naslov, datum, kratak opis)
│   │   ├── Countdown.jsx         # Odbrojavanje do trke
│   │   ├── Sponsors.jsx          # Prikaz sponzora
│   │   └── ui.jsx                # Zajedničke UI komponente (Loading, Modal, Field, Notice)
│   ├── context/
│   │   ├── AuthContext.jsx       # Sesija, trenutna uloga, prijava/odjava
│   │   └── RaceContext.jsx       # Podaci o trci dostupni celoj aplikaciji
│   ├── hooks/
│   │   ├── useTracker.js         # Slanje GPS pozicije trkača / volontera
│   │   └── useLivePositions.js   # Pozicije uživo preko WebSocket-a
│   ├── pages/
│   │   ├── public/
│   │   │   ├── HomePage.jsx      # Početna (hero), osnovne informacije i najnovije vesti
│   │   │   ├── AboutPage.jsx     # O maratonu i organizaciji
│   │   │   ├── RacesPage.jsx     # Trke i distance
│   │   │   ├── RoutePage.jsx     # Ruta maratona na mapi
│   │   │   ├── SchedulePage.jsx  # Satnica
│   │   │   ├── LivePage.jsx      # Mapa uživo za goste (bez ličnih podataka)
│   │   │   ├── NewsPage.jsx      # Lista vesti (/news) i pojedinačna vest (/news/:slug)
│   │   │   ├── ResultsPage.jsx   # Rezultati i proseci
│   │   │   ├── ContactPage.jsx   # Kontakt forma + validacija
│   │   │   ├── LoginPage.jsx     # Prijava
│   │   │   └── RegisterPage.jsx  # Registracija
│   │   ├── runner/
│   │   │   ├── RunnerLivePage.jsx  # Svoja pozicija, ruta, sakrivanje, volonteri, hitno
│   │   │   └── RunnerStatsPage.jsx # Lični prosek i poređenje sa ostalim trkačima
│   │   ├── volunteer/
│   │   │   └── VolunteerLivePage.jsx # Trkači i volonteri, upozorenja o izlasku sa rute, hitni pozivi
│   │   └── admin/
│   │       ├── AdminLayout.jsx    # Okvir admin panela i bočna navigacija
│   │       ├── OverviewPage.jsx   # Glavni pregled
│   │       ├── CrudTable.jsx      # Zajednička tabela za CRUD
│   │       ├── PeoplePages.jsx    # Korisnici, trkači i volonteri
│   │       ├── RaceInfoPage.jsx   # Termini, tekstovi, distance, satnica, rezultati, sponzori
│   │       ├── RouteAdminPage.jsx # Ruta i deonice (OSRM)
│   │       └── ContentPages.jsx   # Vesti, hitni pozivi i poruke
│   ├── services/
│   │   ├── api.js                # Pozivi ka PHP backendu
│   │   ├── gpsApi.js             # Pozivi i WebSocket ka Python API-ju
│   │   └── osrm.js               # Računanje rute preko OSRM-a
│   ├── styles/
│   │   ├── base.css              # Osnovni stilovi, zaglavlje, navigacija, responzivni raspored
│   │   └── app.css               # Stilovi aplikacije: mape, admin panel, forme
│   ├── utils/
│   │   └── format.js             # Formatiranje datuma, tempa, uloga i tipova hitnih slučajeva
│   ├── config.js                 # Adrese API-ja, OSRM-a i mapa
│   ├── App.jsx                   # Javne i zaštićene rute
│   └── main.jsx                  # Ulazna tačka React aplikacije
│
├── docs/
│   └── deploy/
│       ├── nginx.conf            # Primer nginx konfiguracije (postavljanje bez Dockera)
│       └── beostride-gps.service # systemd servis za Python GPS API (postavljanje bez Dockera)
│
├── docker/
│   ├── db/
│   │   └── 00-empty.sql          # Prazan SQL fajl koji se koristi kada demo podaci nisu uključeni (DB_SEED_FILE)
│   ├── php/
│   │   ├── Dockerfile            # PHP-FPM 8.3 sa pdo_mysql; kopira backend/php
│   │   └── zzz-env.conf          # clear_env = no, da PHP-FPM čita promenljive okruženja
│   ├── gps/
│   │   └── Dockerfile            # Python 3.12 i uvicorn; kopira backend/python-api
│   └── nginx/
│       ├── app.conf              # Zajednička pravila: statički fajlovi, /api (PHP-FPM), /gps (WebSocket)
│       ├── http.conf.template    # HTTP server blok (NGINX_MODE=http)
│       ├── https.conf.template   # HTTPS server blok i preusmeravanje sa HTTP-a (NGINX_MODE=https)
│       └── reload.sh             # Ponovno učitavanje Nginx-a na 12 sati, radi obnovljenog sertifikata
│
├── scripts/
│   └── enable-https.sh           # Prelazak na domen i Let's Encrypt sertifikat jednom komandom
│
├── certbot/
│   ├── conf/                     # Sertifikati i Let's Encrypt nalog (ne objavljuje se, samo .gitkeep)
│   └── www/                      # ACME provera (ne objavljuje se, samo .gitkeep)
│
├── index.html                    # HTML ulaz, favicon i meta podaci
├── vite.config.js
├── package.json
├── package-lock.json
├── .env.example                  # Adrese API-ja za frontend (razvojno okruženje)
├── .env.docker.example           # Primer podešavanja za Docker; kopira se u .env
├── .dockerignore                 # Izuzeci iz konteksta građenja Docker slika
├── .gitignore                    # Izuzima .env, sertifikate, ključeve, rezervne kopije i zavisnosti
├── docker-compose.yml            # Servisi: db, php, gps, web (Nginx) i certbot
├── LICENSE
├── Progress.md
├── CONTRIBUTING.md
├── README.md
└── README-DOCKER.md              # Pokretanje, HTTPS, održavanje i rešavanje problema u Docker-u
```

## Docker okruženje

| Servis | Fajlovi | Opis |
|---|---|---|
| `db` | `docker-compose.yml`, `database/schema.sql`, `docker/db/` | MariaDB 11.4; tabele se prave iz `schema.sql` pri prvom pokretanju, a demo podaci se uključuju preko `DB_SEED_FILE` |
| `php` | `docker/php/` | PHP-FPM 8.3 sa kodom iz `backend/php`; podešavanja stižu preko promenljivih okruženja |
| `gps` | `docker/gps/` | Python 3.12 i uvicorn sa kodom iz `backend/python-api` |
| `web` | `docker/nginx/`, `dist/` | Nginx; servira izgrađeni frontend, prosleđuje `/api` ka `php` i `/gps` (WebSocket) ka `gps` |
| `certbot` | `certbot/`, `scripts/enable-https.sh` | Izdavanje i automatska obnova Let's Encrypt sertifikata; uključuje se tek nakon prelaska na HTTPS |

Frontend se ne gradi unutar Docker-a: direktorijum `dist/` nastaje komandom `npm run build` i montira se u `web` kontejner.

## Tok izmena

| Šta je izmenjeno | Šta je potrebno pokrenuti |
|---|---|
| Frontend (`src/`, `public/`) | `npm run build` |
| PHP ili Python kod | `docker compose up -d --build php gps` |
| `.env` | `docker compose up -d` |
| Nginx konfiguracija (`docker/nginx/`) | `docker compose up -d --force-recreate web` |
| Šema baze (`database/schema.sql`) | Izvršava se samo pri prvom kreiranju volumena; za postojeću bazu koristi se migracija iz `database/migrations/` |

## Fajlovi koji se ne objavljuju

Sledeće ne sme da se nađe u repozitorijumu, a `.gitignore` to izuzima:

- `.env` i svi `.env.*` fajlovi, osim `.env.example` i `.env.docker.example`,
- sertifikati i privatni ključevi (`certbot/conf/*`, `*.pem`, `*.key`, `*.crt`),
- rezervne kopije baze (`backup-*.sql`, `*.sql.gz`) i arhive (`*.zip`, `*.tar.gz`),
- `node_modules/`, `dist/`, `.venv/`, `__pycache__/`.

Pre svake predaje izmena proverava se `git status`, da među izmenjenim fajlovima nema nijednog od navedenih.

## Provera pre predaje izmena

- `npm run build` prolazi bez grešaka.
- `docker compose config` ne prijavljuje grešku u konfiguraciji.
- Struktura u ovom dokumentu odgovara stvarnim fajlovima (nova ili obrisana datoteka unosi se i ovde).
- Novi API endpointi i promenljive okruženja zabeleženi su u [README.md](README.md), a promenljive Docker postavke u [README-DOCKER.md](README-DOCKER.md).
- Demo nalozi i lozinke iz `seed.sql` koriste se samo za testiranje.
