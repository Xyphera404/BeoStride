beostride/
├── database/
│   ├── schema.sql                # Kreiranje tabela: users, runners, volunteers, positions, emergencies, race_info, posts
│   └── seed.sql                  # Test podaci (demo nalozi, trkači, volonteri, ruta, informacije i početni blog postovi)
│
├── backend/
│   ├── php/
│   │   ├── config/
│   │   │   └── db.php            # Konekcija na MariaDB i CORS/zaglavlja
│   │   ├── auth/
│   │   │   ├── login.php         # Prijava i provera lozinke (hash)
│   │   │   ├── register.php      # Registracija korisnika
│   │   │   └── session.php       # Provera uloge i sesije
│   │   ├── race/
│   │   │   ├── info.php          # Javne informacije o trci, rezultati i proseci
│   │   │   ├── route.php         # Podaci o ruti i deonicama
│   │   │   ├── posts.php         # Javno čitanje objavljenih blog postova (lista i pojedinačni post)
│   │   │   └── contact.php       # Obrada kontakt forme
│   │   ├── runner/
│   │   │   └── stats.php         # Lični prosek (tempo/brzina) i poređenje sa ostalima
│   │   ├── volunteer/
│   │   │   └── off_route.php     # Provera izlaska trkača sa rute
│   │   ├── emergency/
│   │   │   ├── create.php        # Slanje hitnog poziva (trkač / volonter)
│   │   │   ├── update.php        # Promena statusa (poslat / preuzet / zatvoren)
│   │   │   └── list.php          # Pregled aktivnih i ranijih poziva
│   │   └── admin/
│   │       ├── users.php         # CRUD korisnika i dodela uloga
│   │       ├── runners.php       # Evidencija trkača i startni brojevi
│   │       ├── volunteers.php    # Evidencija volontera, deonice, kontakt
│   │       ├── race_info.php     # Izmena termina, tekstova, rezultata i proseka
│   │       └── posts.php         # CRUD blog postova: dodavanje novog, izmena i brisanje starih objava
│   │
│   └── python-api/
│       ├── app.py                # Glavni entrypoint API servisa (FastAPI / Flask)
│       ├── routes/
│       │   ├── positions.py      # Prijem i čitanje GPS pozicija uživo
│       │   └── geofence.py       # Logika detekcije izlaska sa rute
│       ├── requirements.txt      # Python zavisnosti
│       └── .env.example          # Primer promenljivih okruženja
│
├── src/
│   ├── assets/                   # Slike, ikone, logotipi, slike za blog objave
│   ├── components/
│   │   ├── Navbar.jsx            # Navigacija prilagođena ulozi i stanju prijave (uključujući Blog/Vesti)
│   │   ├── ProtectedRoute.jsx    # Zaštita ruta prema ulozi (runner, volunteer, admin)
│   │   ├── MapView.jsx           # Komponenta mape, rute, markera i hitnih poziva
│   │   ├── EmergencyButton.jsx   # Brzo označavanje hitnog slučaja sa lokacijom
│   │   └── PostCard.jsx          # Kartica blog posta na javnom sajtu (naslov, datum, kratak opis)
│   ├── context/
│   │   └── AuthContext.jsx       # Sesija u localStorage / sessionStorage i trenutna uloga
│   ├── pages/
│   │   ├── public/
│   │   │   ├── HomePage.jsx      # Početna (hero) sa osnovnim informacijama i najnovijim objavama
│   │   │   ├── AboutPage.jsx     # O maratonu i o timu/organizaciji
│   │   │   ├── RoutePage.jsx     # Prikaz rute maratona na mapi
│   │   │   ├── InfoPage.jsx      # Vremena održavanja i proseci (tokom / posle trke)
│   │   │   ├── BlogPage.jsx      # Javna stranica sa svim objavljenim postovima
│   │   │   ├── PostDetailPage.jsx # Prikaz pojedinačnog blog posta
│   │   │   ├── ContactPage.jsx   # Kontakt forma + JS validacija
│   │   │   ├── GuestMapPage.jsx  # Mapa za goste (trkači i volonteri bez ličnih podataka)
│   │   │   ├── LoginPage.jsx     # Prijava
│   │   │   └── RegisterPage.jsx  # Registracija
│   │   ├── runner/
│   │   │   ├── RunnerMapPage.jsx # Svoja GPS pozicija, ruta, ostali trkači (sakrivanje), volonteri
│   │   │   └── RunnerStatsPage.jsx # Lični prosek i poređenje sa prosekom svih trkača
│   │   ├── volunteer/
│   │   │   └── VolunteerMapPage.jsx # Ostali volonteri, svi trkači, obaveštenje o izlasku sa rute
│   │   └── admin/
│   │       ├── AdminDashboard.jsx   # Glavni pregled admin panela
│   │       ├── ManageUsers.jsx      # Korisnici i uloge
│   │       ├── ManageRunners.jsx    # Trkači i startni brojevi
│   │       ├── ManageVolunteers.jsx # Volonteri, deonice, kontakt
│   │       ├── ManageRaceInfo.jsx   # Termini, tekstovi, rezultati i proseci
│   │       ├── ManagePosts.jsx      # Upravljanje blogom: novi post, izmena, brisanje starih postova
│   │       └── ManageEmergencies.jsx # Svi hitni pozivi i zatvaranje
│   ├── services/
│   │   ├── api.js                # Pozivi ka PHP backendu
│   │   ├── postsApi.js           # Pozivi za javno čitanje i admin CRUD blog postova
│   │   └── gpsApi.js             # Pozivi ka Python API-ju za GPS pozicije
│   ├── styles/
│   │   └── global.css            # Responzivni stilovi, flexbox i grid raspored
│   ├── App.jsx                   # Definicija javnih (uključujući /blog i /blog/:slug) i zaštićenih ruta
│   └── main.jsx                  # Ulazna tačka React aplikacije
│
├── .gitignore
├── LICENSE
├── Progress.md
└── README.md