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
│   └── images/                   # Naslovne grafike za vesti (cover-*.svg)
│
├── src/
│   ├── components/
│   │   ├── Navbar.jsx            # Navigacija: desktop u jednom redu, na telefonu pun meni (Prijava/Registracija na vrhu)
│   │   ├── Footer.jsx            # Podnožje sajta
│   │   ├── Logo.jsx              # Logo (SVG), isti kao favicon
│   │   ├── ProtectedRoute.jsx    # Zaštita ruta prema ulozi (runner, volunteer, admin)
│   │   ├── LiveMap.jsx           # Mapa (Leaflet): ruta, trkači, volonteri, hitni pozivi
│   │   ├── TrackingPanel.jsx     # Status GPS praćenja i dozvole za lokaciju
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
│       ├── nginx.conf            # Primer nginx konfiguracije
│       └── beostride-gps.service # systemd servis za Python GPS API
│
├── index.html                    # HTML ulaz, favicon i meta podaci
├── vite.config.js
├── package.json
├── package-lock.json
├── .env.example                  # Adrese API-ja za frontend
├── .gitignore
├── LICENSE
├── Progress.md
├── CONTRIBUTING.md
└── README.md
```
