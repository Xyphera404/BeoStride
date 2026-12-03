```text
beostride/
│
├── database/
│   ├── schema.sql                 # Kreiranje svih potrebnih tabela
│   └── seed.sql                   # Test podaci i demo nalozi
│
├── backend/
│   ├── php/
│   │   ├── config/
│   │   │   └── db.php             # Konekcija sa bazom i CORS zaglavlja
│   │   ├── auth/
│   │   │   ├── login.php          # Prijava korisnika i provera lozinke
│   │   │   ├── register.php       # Registracija korisnika
│   │   │   └── session.php        # Provera sesije i korisničke uloge
│   │   ├── race/
│   │   │   ├── info.php           # Informacije o trci, rezultati i proseci
│   │   │   ├── route.php          # Podaci o ruti i deonicama
│   │   │   ├── posts.php          # Prikaz objavljenih blog postova
│   │   │   └── contact.php        # Obrada kontakt forme
│   │   ├── runner/
│   │   │   └── stats.php          # Lični prosek i poređenje sa ostalim trkačima
│   │   ├── volunteer/
│   │   │   └── off_route.php      # Provera izlaska trkača sa rute
│   │   ├── emergency/
│   │   │   ├── create.php         # Slanje hitnog poziva
│   │   │   ├── update.php         # Promena statusa hitnog poziva
│   │   │   └── list.php           # Pregled aktivnih i ranijih poziva
│   │   └── admin/
│   │       ├── users.php          # Upravljanje korisnicima i ulogama
│   │       ├── runners.php        # Evidencija trkača i startnih brojeva
│   │       ├── volunteers.php     # Evidencija volontera i njihovih deonica
│   │       ├── race_info.php      # Izmena informacija o trci i rezultata
│   │       └── posts.php          # Dodavanje, izmena i brisanje blog postova
│   │
│   └── python-api/
│       ├── app.py                 # Glavna ulazna tačka API servisa
│       ├── routes/
│       │   ├── positions.py       # Prijem i čitanje GPS pozicija uživo
│       │   └── geofence.py        # Detekcija izlaska sa rute
│       ├── requirements.txt       # Python zavisnosti
│       └── .env.example           # Primer konfiguracije okruženja
│
├── src/
│   ├── assets/                    # Slike, ikone i logotipi
│   ├── components/
│   │   ├── Navbar.jsx             # Navigacija aplikacije
│   │   ├── ProtectedRoute.jsx     # Zaštita stranica prema korisničkoj ulozi
│   │   ├── MapView.jsx            # Mapa, ruta, markeri i hitni pozivi
│   │   ├── EmergencyButton.jsx    # Dugme za prijavu hitnog slučaja
│   │   └── PostCard.jsx            # Kartica blog objave
│   ├── context/
│   │   └── AuthContext.jsx        # Upravljanje sesijom i korisničkom ulogom
│   ├── pages/
│   │   ├── public/
│   │   │   ├── HomePage.jsx       # Početna stranica
│   │   │   ├── AboutPage.jsx      # Informacije o maratonu i organizaciji
│   │   │   ├── RoutePage.jsx      # Prikaz rute maratona
│   │   │   ├── InfoPage.jsx       # Informacije o trci i rezultatima
│   │   │   ├── BlogPage.jsx       # Lista objavljenih blog postova
│   │   │   ├── PostDetailPage.jsx # Prikaz pojedinačnog blog posta
│   │   │   ├── ContactPage.jsx    # Kontakt forma i validacija
│   │   │   ├── GuestMapPage.jsx   # Javna mapa bez ličnih podataka
│   │   │   ├── LoginPage.jsx      # Prijava korisnika
│   │   │   └── RegisterPage.jsx   # Registracija korisnika
│   │   ├── runner/
│   │   │   ├── RunnerMapPage.jsx  # GPS pozicija, ruta i ostali trkači
│   │   │   └── RunnerStatsPage.jsx # Lična statistika i poređenje proseka
│   │   ├── volunteer/
│   │   │   └── VolunteerMapPage.jsx # Mapa trkača i praćenje rute
│   │   └── admin/
│   │       ├── AdminDashboard.jsx    # Glavni pregled admin panela
│   │       ├── ManageUsers.jsx       # Upravljanje korisnicima i ulogama
│   │       ├── ManageRunners.jsx     # Upravljanje trkačima
│   │       ├── ManageVolunteers.jsx  # Upravljanje volonterima
│   │       ├── ManageRaceInfo.jsx    # Izmena informacija o trci
│   │       ├── ManagePosts.jsx       # Upravljanje blog objavama
│   │       └── ManageEmergencies.jsx # Pregled i zatvaranje hitnih poziva
│   ├── services/
│   │   ├── api.js                 # Pozivi ka PHP backendu
│   │   ├── postsApi.js            # Pozivi za upravljanje blog objavama
│   │   └── gpsApi.js              # Pozivi ka Python GPS API-ju
│   ├── styles/
│   │   └── global.css             # Globalni i responzivni stilovi
│   ├── App.jsx                    # Definicija aplikacionih ruta
│   └── main.jsx                   # Ulazna tačka React aplikacije
│
├── .gitignore                     # Fajlovi isključeni iz Git-a
├── LICENSE                        # Licenca projekta
├── Progress.md                    # Praćenje napretka projekta
└── README.md                      # Dokumentacija projekta
```
