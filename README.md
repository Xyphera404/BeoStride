# BeoStride

Projekat tima **NullPointer** za **Hakaton za srednjoškolce (HZS 9.0)**.

Trenutni status razvoja nalazi se u [Progress.md](Progress.md), a postavljanje na server pomoću Dockera opisano je u [README-DOCKER.md](README-DOCKER.md).

---

## Tim NullPointer

| Ime | Uloga |
|---|---|
| Marko Krstić | Kapiten, backend |
| Milenko Petaković | Dizajner |
| Jovan Radulović | Frontend |

---

## Sadržaj

- [Tim NullPointer](#tim-nullpointer)
- [Tehnologije](#tehnologije)
- [Struktura projekta](#struktura-projekta)
- [Zahtevi i instalacija](#zahtevi-i-instalacija)
- [Pokretanje projekta u razvojnom okruženju](#pokretanje-projekta-u-razvojnom-okruženju)
- [Pokretanje pomoću Dockera](#pokretanje-pomoću-dockera)
- [Simulacija praćenja uživo](#simulacija-praćenja-uživo)
- [Ažuriranje i rezervne kopije](#ažuriranje-i-rezervne-kopije)
- [Promenljive okruženja](#promenljive-okruženja)
- [GPS i geofencing sistem](#gps-i-geofencing-sistem)
- [OpenStreetMap i OSRM](#openstreetmap-i-osrm)
- [Rešavanje problema](#rešavanje-problema)
- [Dokumentacija projekta](#dokumentacija-projekta)

---

## Tehnologije

Projekat koristi kombinaciju modernih frontend tehnologija i zasebnih backend servisa za obradu podataka, autentifikaciju i GPS praćenje.

| Komponenta | Tehnologija |
|---|---|
| Frontend | React 19, React Router, Vite |
| Interaktivne mape | Leaflet, React-Leaflet |
| Kartografski podaci | OpenStreetMap |
| Izračunavanje ruta | OSRM |
| REST API | PHP 8.1+, PDO |
| GPS API | Python 3.11+, FastAPI |
| Komunikacija uživo | WebSocket |
| Geoprostorna obrada | Shapely, pyproj |
| Baza podataka | MariaDB 10.6+ |
| Web server | Nginx |
| Kontejneri | Docker, Docker Compose |

### Arhitektura

BeoStride je organizovan kao sistem od četiri međusobno povezana dela:

1. **Frontend** – korisnički interfejs razvijen u React-u.
2. **PHP backend** – REST API zadužen za autentifikaciju, korisnike, informacije o trci i administraciju.
3. **Python GPS servis** – obrada GPS koordinata, geofencing i distribucija pozicija putem WebSocket-a.
4. **MariaDB** – centralna baza podataka za korisnike, rezultate, informacije o trci i GPS podatke.

Svaki od ovih delova može da radi u zasebnom Docker kontejneru, iza Nginx-a (v. [README-DOCKER.md](README-DOCKER.md)).

---

## Struktura projekta

```text
BeoStride/
│
├── database/
│   ├── schema.sql
│   ├── seed.sql
│   ├── migrations/
│   └── tools/
│       └── generate_seed.py
│
├── backend/
│   ├── php/
│   │   └── REST API
│   │       ├── auth/
│   │       ├── race/
│   │       ├── runner/
│   │       ├── volunteer/
│   │       ├── emergency/
│   │       └── admin/
│   │
│   └── python-api/
│       ├── positions/
│       ├── geofence/
│       ├── WebSocket
│       └── tools/
│           └── simulate.py
│
├── src/
│   └── React aplikacija
│
├── public/
│   └── Statički fajlovi
│
├── docs/
│   └── deploy/
│       ├── nginx.conf
│       └── beostride-gps.service
│
├── docker/
│   ├── db/
│   ├── gps/
│   ├── nginx/
│   └── php/
│
├── scripts/
│   └── enable-https.sh
│
├── certbot/
│
├── docker-compose.yml
├── .env.docker.example
├── Progress.md
├── CONTRIBUTING.md
├── README.md
└── README-DOCKER.md
```

---

## Zahtevi i instalacija

Za pokretanje projekta potrebno je instalirati sledeće alate:

| Alat | Minimalna verzija |
|---|---|
| Node.js | 20+ |
| npm | Verzija kompatibilna sa Node.js |
| PHP | 8.1+ |
| Python | 3.11+ |
| MariaDB | 10.6+ |

PHP mora imati omogućene ekstenzije `pdo_mysql` i `mbstring`.

Za pokretanje pomoću Dockera potrebni su samo Docker i Node.js (za `npm run build`); PHP, Python, MariaDB i Nginx rade unutar kontejnera. Detalji su u [README-DOCKER.md](README-DOCKER.md).

### Instalacija na Ubuntu / Debian

Ažuriranje sistema i instalacija potrebnih paketa:

```bash
sudo apt update
sudo apt install -y mariadb-server php-cli php-mysql php-mbstring python3 python3-venv python3-pip nodejs npm
```

Provera instaliranih verzija:

```bash
node -v
npm -v
php -v
python3 --version
mariadb --version
```

Provera PHP ekstenzija:

```bash
php -m | grep -E "pdo_mysql|mbstring"
```

Ukoliko je instalirana verzija Node.js starija od 20, potrebno je instalirati noviju verziju preko [zvaničnog sajta Node.js](https://nodejs.org/) ili pomoću alata `nvm`.

**Windows:** Moguće je koristiti XAMPP za PHP i MariaDB, uz zasebnu instalaciju Node.js i Python-a. Komande za pokretanje su iste, osim aktiviranja Python virtuelnog okruženja:

```powershell
.venv\Scripts\activate
```

---

## Pokretanje projekta u razvojnom okruženju

Projekat se pokreće kroz četiri komponente: MariaDB bazu, PHP API, Python GPS API i React frontend.

Svaka komponenta radi nezavisno, pa je za razvoj potrebno koristiti više terminala.

### 1. Baza podataka

Pokretanje MariaDB servisa:

```bash
sudo systemctl start mariadb
```

Kreiranje baze i tabela:

```bash
sudo mariadb --default-character-set=utf8mb4 < database/schema.sql
```

Uvoz demonstracionih podataka:

```bash
sudo mariadb --default-character-set=utf8mb4 < database/seed.sql
```

Kreiranje korisnika baze:

```bash
sudo mariadb -e "CREATE USER 'beostride'@'127.0.0.1' IDENTIFIED BY 'IZABERITE_LOZINKU'; GRANT ALL ON beostride.* TO 'beostride'@'127.0.0.1'; FLUSH PRIVILEGES;"
```

Ukoliko se za pristup MariaDB koristi lozinka, umesto `sudo mariadb` potrebno je koristiti:

```bash
mariadb -u root -p
```

> **Važno:** `schema.sql` briše i ponovo kreira postojeće tabele. Ne pokretati ga nad bazom čiji podaci moraju biti sačuvani. Za postojeće instalacije koristi se migracija `database/migrations/001_upgrade_existing_database.sql`, koja dodaje tabele koje nedostaju.

### Demonstracioni podaci

Datoteka `seed.sql` sadrži isključivo demonstracione podatke, uključujući izmišljene trkače, rezultate, satnicu i probnu stazu dužine približno 24 km.

Ovi podaci nisu zvanične informacije o Beogradskom maratonu.

Polje `demo_data` u tabeli `race_info` označava da se koriste demonstracioni podaci i omogućava prikaz odgovarajuće napomene posetiocima. Ova oznaka može se isključiti iz administratorskog panela u sekciji **Informacije o trci**.

Za ponovno generisanje seed podataka koristi se:

```bash
python3 database/tools/generate_seed.py
```

Za generisanje heševa lozinki potrebno je da PHP bude dostupan kroz sistemski `PATH`.

### Demonstracioni korisnički nalozi

Sledeći nalozi namenjeni su isključivo lokalnom razvoju i testiranju.

| Uloga | Email | Lozinka |
|---|---|---|
| Administrator | admin@beostride.rs | admin123 |
| Trkač | trkac@beostride.rs | trkac123 |
| Volonter | volonter@beostride.rs | volonter123 |

Dostupni su i dodatni test nalozi: `trkac2` do `trkac14` i `volonter2` do `volonter7`, na domenu `beostride.rs`, sa odgovarajućim zajedničkim lozinkama `trkac123` i `volonter123`.

Ove naloge i lozinke obavezno ukloniti ili promeniti pre produkcionog puštanja.

### 2. PHP REST API

**Terminal 1:**

```bash
cd backend/php
cp .env.example .env
nano .env
```

U `.env` datoteci potrebno je podesiti pristupne podatke za bazu, posebno `DB_PASSWORD`.

Pokretanje razvojnog servera:

```bash
php -S 127.0.0.1:8000 -t .
```

API je dostupan na:

```text
http://127.0.0.1:8000
```

Provera rada:

```bash
curl http://127.0.0.1:8000/race/info.php
```

### 3. Python GPS API

**Terminal 2:**

```bash
cd backend/python-api

python3 -m venv .venv
source .venv/bin/activate

pip install -r requirements.txt

cp .env.example .env
nano .env
```

U `.env` datoteci podesiti `DB_PASSWORD` i ostale potrebne parametre.

Pokretanje:

```bash
python app.py
```

Alternativno, servis se može pokrenuti direktno pomoću Uvicorn-a:

```bash
uvicorn app:app --host 127.0.0.1 --port 8001
```

GPS API je dostupan na:

```text
http://127.0.0.1:8001
```

Provera rada:

```bash
curl http://127.0.0.1:8001/positions/latest
```

### 4. React frontend

**Terminal 3, iz korenskog direktorijuma projekta:**

```bash
npm install
cp .env.example .env
npm run dev
```

Frontend je dostupan na:

```text
http://localhost:5173
```

Vite razvojni server automatski prosleđuje zahteve:

- `/api` → PHP API na portu `8000`
- `/gps` → Python GPS API na portu `8001`

Ovakva konfiguracija omogućava da frontend i backend tokom razvoja koriste isti domen, što olakšava rad sa sesijama i kolačićima.

Za proveru produkcijske verzije lokalno:

```bash
npm run build
npm run preview
```

Preview server je dostupan na `http://localhost:4173`. U ovom režimu `/api` i `/gps` nisu automatski prosleđeni, pa se za kompletno testiranje preporučuje korišćenje `npm run dev`.

### Pregled svih servisa

| Terminal | Direktorijum | Komanda |
|---|---|---|
| 1 | `backend/php` | `php -S 127.0.0.1:8000 -t .` |
| 2 | `backend/python-api` | `source .venv/bin/activate && python app.py` |
| 3 | Koren projekta | `npm run dev` |
| 4 (opciono) | `backend/python-api` | `source .venv/bin/activate && python tools/simulate.py` |

MariaDB mora biti aktivna u pozadini tokom rada svih komponenti.

---

## Pokretanje pomoću Dockera

Celokupan sistem može da se pokrene u zasebnim kontejnerima, bez ručne instalacije PHP-a, Python-a, MariaDB-a i Nginx-a:

| Kontejner | Uloga |
|---|---|
| `web` | Nginx; servira `dist/`, prosleđuje `/api` ka PHP-u i `/gps` ka GPS servisu (uključujući WebSocket) |
| `php` | PHP-FPM sa REST API-jem |
| `gps` | Python GPS API i WebSocket |
| `db` | MariaDB; podaci se čuvaju u Docker volumenu |
| `certbot` | Let's Encrypt sertifikat i automatska obnova (uključuje se tek nakon prelaska na HTTPS) |

Osnovno pokretanje (HTTP, bez domena):

```bash
npm ci
npm run build
cp .env.docker.example .env
docker compose up -d --build
```

Lozinke baze (`DB_PASSWORD`, `DB_ROOT_PASSWORD`) u `.env` fajlu postavljaju se pre prvog pokretanja. Prelazak na domen i HTTPS vrši se komandom `scripts/enable-https.sh DOMEN EMAIL`, gde je `DOMEN` mesto za domen, a `EMAIL` mesto za email adresu.

Kompletno uputstvo (promenljive, HTTPS, demo podaci, simulacija, ažuriranje, rezervne kopije i rešavanje problema) nalazi se u [README-DOCKER.md](README-DOCKER.md).

---

## Simulacija praćenja uživo

BeoStride poseduje sistem za simulaciju GPS kretanja koji omogućava demonstraciju funkcionalnosti praćenja bez korišćenja stvarnih GPS uređaja.

Simulacija prijavljuje 14 demonstracionih trkača i 7 volontera i periodično šalje njihove pozicije duž definisane trase. Jedan trkač povremeno izlazi izvan rute, što omogućava testiranje geofencing sistema i upozorenja.

Pokretanje simulacije:

```bash
cd backend/python-api
source .venv/bin/activate
python tools/simulate.py
```

### Dostupne opcije

| Parametar | Podrazumevano | Opis |
|---|---|---|
| `--speedup` | `3` | Faktor ubrzanja kretanja trkača |
| `--interval` | `2` | Interval slanja GPS pozicija u sekundama |
| `--offroute` | `3` | Redni broj trkača koji izlazi sa rute; `0` isključuje |
| `--duration` | `0` | Trajanje simulacije u sekundama; `0` znači neograničeno |
| `--php` | `http://127.0.0.1:8000` | Adresa PHP API-ja |
| `--gps` | `http://127.0.0.1:8001` | Adresa Python GPS API-ja |

Primeri:

```bash
python tools/simulate.py --speedup 20
python tools/simulate.py --speedup 100 --duration 120
python tools/simulate.py --offroute 0
```

Simulacija se zaustavlja pomoću `Ctrl+C`.

### Pregled rezultata simulacije

| Funkcionalnost | Lokacija |
|---|---|
| Javna mapa uživo | `http://localhost:5173/live` |
| Volonterski prikaz | `/volunteer/live` |
| Lični prikaz trkača | Dostupan nakon prijave |

Volonterski prikaz omogućava praćenje učesnika i prikaz upozorenja kada trkač napusti definisanu trasu.

### Bezbednost simulacije

Simulirane pozicije imaju posebnu oznaku, a server za njih ne primenjuje standardnu proveru nerealnih GPS skokova.

Ova funkcionalnost je dozvoljena samo u razvojnom okruženju:

```env
APP_ENV=development
ALLOW_SIMULATION=1
```

U produkcionom okruženju simulacija je isključena:

```env
APP_ENV=production
ALLOW_SIMULATION=0
```

Server u produkciji odbija simulirane pozicije. Nakon izmene konfiguracije potrebno je restartovati Python GPS API.

U Docker okruženju simulacija se pokreće unutar `gps` kontejnera, uz `ALLOW_SIMULATION=1` u `.env` fajlu (v. [README-DOCKER.md](README-DOCKER.md)).

---

## Postavljanje na produkcioni server

Sledeća konfiguracija opisuje postavljanje BeoStride platforme na Ubuntu/Debian server koristeći Nginx, MariaDB, PHP-FPM i HTTPS.

Za primer se koristi domen `beostride.example`, koji je potrebno zameniti stvarnim domenom.

Alternativa ručnoj konfiguraciji je Docker postavka, opisana u [README-DOCKER.md](README-DOCKER.md).

> **Napomena:** HTTPS je obavezan za pristup geolokaciji u modernim internet pregledačima, osim na `localhost` adresama.

### 1. Instalacija serverskih paketa

```bash
sudo apt update

sudo apt install -y nginx mariadb-server php-fpm php-mysql php-mbstring python3 python3-venv python3-pip certbot python3-certbot-nginx
```

Node.js je potreban samo ako se frontend gradi direktno na serveru. U suprotnom, frontend se može izgraditi lokalno i preneti na server.

### 2. Prenos projekta na server

Iz korenskog direktorijuma projekta, na lokalnom računaru:

```bash
rsync -av --exclude node_modules --exclude dist --exclude .git --exclude '.env' --exclude .venv --exclude __pycache__ ./ korisnik@server:/var/www/beostride/
```

Na serveru kreirati direktorijum i podesiti vlasništvo:

```bash
sudo mkdir -p /var/www/beostride
sudo chown -R www-data:www-data /var/www/beostride
```

Alternativno, projekat se može preneti kao ZIP arhiva i raspakovati u `/var/www/beostride`.

### 3. Konfiguracija baze podataka

Uvoz strukture baze:

```bash
sudo mariadb --default-character-set=utf8mb4 < /var/www/beostride/database/schema.sql
```

Kreiranje korisnika:

```bash
sudo mariadb -e "CREATE USER 'beostride'@'127.0.0.1' IDENTIFIED BY 'JAKA_LOZINKA'; GRANT ALL ON beostride.* TO 'beostride'@'127.0.0.1'; FLUSH PRIVILEGES;"
```

U produkciji se `seed.sql` ne uvozi, osim ako je namerno potrebno koristiti demonstracione podatke.

Pošto bez seed datoteke ne postoji administratorski nalog, potrebno je kreirati ga kroz registraciju na sajtu, a zatim mu dodeliti administratorsku ulogu:

```bash
sudo mariadb beostride -e "UPDATE users SET role='admin' WHERE email='EMAIL';"
```

Oznaka `EMAIL` je mesto za email adresu registrovanog naloga.

Ukoliko se ipak koriste demonstracioni podaci, obavezno ukloniti demo naloge i promeniti sve podrazumevane lozinke.

### 4. Izgradnja frontend aplikacije

Na lokalnom računaru ili serveru:

```bash
npm ci
npm run build
```

Izgradnjom nastaje `dist/` direktorijum sa optimizovanim statičkim fajlovima.

Ako je frontend izgrađen lokalno, preneti ga na server:

```bash
rsync -av --delete dist/ korisnik@server:/var/www/beostride/dist/
```

Podrazumevana konfiguracija koristi `/api` i `/gps` na istom domenu preko Nginx-a, tako da posebne API adrese u frontend `.env` datoteci nisu potrebne.

### 5. PHP backend

Konfiguracija:

```bash
cd /var/www/beostride/backend/php

sudo -u www-data cp .env.example .env
sudo -u www-data nano .env
```

Primer produkcionih vrednosti:

```env
DB_PASSWORD=JAKA_LOZINKA
APP_ENV=production
APP_SECURE_COOKIES=1
CORS_ALLOWED_ORIGINS=https://beostride.example
```

PHP API se izvršava preko PHP-FPM servisa. Nije potrebno pokretati zaseban PHP razvojni server.

### 6. Python GPS servis

Kreiranje virtuelnog okruženja i instalacija zavisnosti:

```bash
cd /var/www/beostride/backend/python-api

sudo -u www-data python3 -m venv .venv
sudo -u www-data .venv/bin/pip install -r requirements.txt

sudo -u www-data cp .env.example .env
sudo -u www-data nano .env
```

Produkciona konfiguracija:

```env
APP_ENV=production
ALLOW_SIMULATION=0
DB_PASSWORD=JAKA_LOZINKA
CORS_ALLOWED_ORIGINS=https://beostride.example
```

Instalacija systemd servisa:

```bash
sudo cp /var/www/beostride/docs/deploy/beostride-gps.service /etc/systemd/system/

sudo systemctl daemon-reload
sudo systemctl enable --now beostride-gps
sudo systemctl status beostride-gps
```

GPS servis treba pokretati kao jedan proces, bez `--workers` opcije, jer se WebSocket veze i stanje alarma čuvaju u memoriji procesa.

Praćenje logova:

```bash
sudo journalctl -u beostride-gps -f
```

### 7. Nginx i HTTPS

Nginx konfiguracija nalazi se u:

```text
docs/deploy/nginx.conf
```

Potrebno je podesiti odgovarajući domen, putanju do frontend fajlova i PHP-FPM socket u skladu sa instaliranom verzijom PHP-a.

Nakon aktiviranja Nginx konfiguracije i provere:

```bash
sudo nginx -t
sudo systemctl reload nginx
```

Izdavanje HTTPS sertifikata pomoću Let's Encrypt:

```bash
sudo certbot --nginx -d beostride.example
```

---

## Ažuriranje i rezervne kopije

### Ažuriranje frontend aplikacije

Nakon izmene frontend koda:

```bash
npm run build
rsync -av --delete dist/ korisnik@server:/var/www/beostride/dist/
```

### Ažuriranje backend servisa

Nakon prenosa novih backend fajlova:

```bash
cd /var/www/beostride/backend/python-api

sudo -u www-data .venv/bin/pip install -r requirements.txt

sudo systemctl restart beostride-gps
sudo systemctl reload php*-fpm
```

### Rezervna kopija baze

Kreiranje SQL bekapa:

```bash
sudo mariadb-dump --single-transaction beostride > beostride-$(date +%F).sql
```

Vraćanje baze iz rezervne kopije:

```bash
sudo mariadb beostride < beostride-2026-12-05.sql
```

Pre vraćanja baze preporučuje se kreiranje nove rezervne kopije trenutnog stanja.

---

## Promenljive okruženja

Konfiguracija projekta se nalazi u `.env` datotekama. Ove datoteke sadrže parametre povezivanja, bezbednosne opcije i podešavanja servisa.

### Frontend

Lokacija: `.env`

| Promenljiva | Opis |
|---|---|
| `VITE_PHP_API_URL` | Adresa PHP API-ja; podrazumevano `/api` |
| `VITE_GPS_API_URL` | Adresa GPS API-ja; podrazumevano `/gps` |
| `VITE_OSRM_URL` | Adresa OSRM servisa |
| `VITE_OSM_TILE_URL` | Adresa OpenStreetMap tile servisa |

Frontend promenljive učitavaju se prilikom pokretanja Vite razvojnog servera ili izgradnje produkcijske verzije.

### PHP backend

Lokacija: `backend/php/.env`

| Promenljiva | Opis |
|---|---|
| `DB_HOST` | Adresa MariaDB servera |
| `DB_PORT` | Port baze podataka |
| `DB_NAME` | Naziv baze |
| `DB_USER` | Korisničko ime baze |
| `DB_PASSWORD` | Lozinka baze |
| `APP_ENV` | Okruženje aplikacije |
| `APP_SECURE_COOKIES` | Korišćenje sigurnih HTTPS kolačića |
| `SESSION_TTL_HOURS` | Trajanje korisničke sesije |
| `CORS_ALLOWED_ORIGINS` | Dozvoljeni CORS domeni |
| `LOGIN_RATE_LIMIT` | Ograničenje pokušaja prijave |

### Python GPS API

Lokacija: `backend/python-api/.env`

| Promenljiva | Opis |
|---|---|
| `APP_ENV` | `development` ili `production` |
| `ALLOW_SIMULATION` | Omogućavanje GPS simulacije |
| `APP_HOST` | Adresa na kojoj servis sluša |
| `APP_PORT` | Port servisa |
| `DB_*` | Parametri povezivanja sa bazom |
| `PHP_API_URL` | Adresa PHP API-ja |
| `CORS_ALLOWED_ORIGINS` | Dozvoljeni CORS domeni |
| `SESSION_COOKIE` | Naziv sesijskog kolačića |
| `GPS_UPDATE_INTERVAL` | Interval GPS ažuriranja |
| `GEOFENCE_DISTANCE` | Prag udaljenosti od rute u metrima |
| `GEOFENCE_RETURN_FACTOR` | Faktor povratka unutar dozvoljene zone |
| `GEOFENCE_CONSECUTIVE` | Broj uzastopnih očitavanja za aktiviranje alarma |
| `MAX_ACCURACY` | Maksimalna dozvoljena GPS greška |
| `MAX_RUNNER_SPEED` | Maksimalna dozvoljena brzina trkača u m/s |
| `POSITION_MAX_AGE` | Maksimalna starost GPS pozicije u sekundama (podrazumevano 300); nakon toga pozicija nestaje sa mape |

### Docker okruženje

Lokacija: `.env` (kopija fajla `.env.docker.example`)

| Promenljiva | Opis |
|---|---|
| `DOMAIN` | Mesto za domen; koristi se kao `server_name` i za putanju sertifikata |
| `SITE_URL` | Javna adresa sajta; mora odgovarati adresi u pregledaču |
| `NGINX_MODE` | `http` ili `https` |
| `HTTP_PORT`, `HTTPS_PORT` | Portovi na hostu (80 i 443) |
| `SECURE_COOKIES` | `1` samo kada sajt radi preko HTTPS-a |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_ROOT_PASSWORD` | Podaci za bazu; lozinke se postavljaju pre prvog pokretanja |
| `DB_SEED_FILE` | Prazno za čistu bazu ili `./database/seed.sql` za demo podatke |
| `SESSION_TTL_HOURS`, `LOGIN_RATE_LIMIT` | Trajanje sesije i ograničenje pokušaja prijave |
| `ALLOW_SIMULATION` | Omogućavanje GPS simulacije (samo za testiranje) |

Podešavanja `php` i `gps` kontejnera stižu iz ovog fajla, pa zasebni `.env` fajlovi u `backend/` nisu potrebni.

Nakon izmene PHP ili Python konfiguracije potrebno je restartovati odgovarajući servis kako bi nove vrednosti bile primenjene (u Docker okruženju: `docker compose up -d`).

---

## GPS i geofencing sistem

Jedna od glavnih funkcionalnosti BeoStride platforme jeste praćenje učesnika u realnom vremenu i automatsko prepoznavanje odstupanja od definisane trase.

### GPS praćenje

Trkači i volonteri šalju svoje GPS koordinate putem:

```text
POST /positions
```

Server proverava da li pozicija pripada prijavljenom korisniku i odbacuje neispravne koordinate, zastarele ili buduće vremenske oznake, nedovoljnu GPS tačnost i nerealne promene položaja.

GPS podaci se čuvaju u dve kategorije:

- `positions` – poslednja poznata pozicija učesnika.
- `position_history` – istorija prethodno zabeleženih pozicija.

Pozicije se distribuiraju povezanim klijentima putem WebSocket endpoint-a:

```text
/ws
```

### Kontrola pristupa GPS podacima

Prikaz podataka zavisi od korisničke uloge:

| Korisnik | Dostupni podaci |
|---|---|
| Gost | Startni brojevi i deonice |
| Trkač | Anonimizovane pozicije ostalih učesnika |
| Volonter | Imena i pozicije učesnika |
| Administrator | Imena i pozicije učesnika |

### Geofencing

Geofencing sistem prati udaljenost trkača od definisane trase i automatski generiše upozorenja kada učesnik izađe iz dozvoljene zone.

Za računanje udaljenosti koriste se:

- Shapely za geometrijsku obradu.
- pyproj za transformaciju koordinata.
- UTM zona 34N za računanje udaljenosti u metrima.

Alarm se aktivira nakon određenog broja uzastopnih očitavanja izvan definisanog praga (`GEOFENCE_CONSECUTIVE`).

Sistem sprečava ponavljanje istog alarma dok je trkač i dalje van trase. Alarm se zatvara kada se trkač vrati unutar zone definisane parametrom `GEOFENCE_RETURN_FACTOR`.

Svi događaji se čuvaju u tabeli:

```text
geofence_alerts
```

Aktivna upozorenja distribuiraju se volonterima i administratorima.

### Ažuriranje trase

Ruta se može menjati iz administratorskog panela. GPS servis automatski učitava novu konfiguraciju u roku od jednog minuta.

Za ručno osvežavanje koristi se administratorski endpoint:

```text
POST /geofence/reload
```

---

## OpenStreetMap i OSRM

BeoStride koristi OpenStreetMap za prikaz kartografskih podataka i OSRM za izračunavanje ruta između definisanih tačaka.

### OpenStreetMap

Mape koriste javne OpenStreetMap pločice:

```text
tile.openstreetmap.org
```

Za korišćenje je potrebno zadržati odgovarajuću atribuciju OpenStreetMap podataka.

Javni tile server namenjen je razvoju i ograničenom saobraćaju. Za produkcionu upotrebu sa većim brojem posetilaca preporučuje se sopstveni ili komercijalni tile server.

Detalji: [OpenStreetMap Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/).

Adresa tile servera podešava se preko:

```env
VITE_OSM_TILE_URL
```

### OSRM

OSRM se koristi za računanje putanja na osnovu definisanih GPS koordinata.

Adresa servisa podešava se preko:

```env
VITE_OSRM_URL
```

Podrazumevani javni OSRM demo server namenjen je testiranju i uglavnom podržava profil vožnje.

Za izračunavanje pešačkih ruta potrebno je koristiti sopstvenu OSRM instancu sa odgovarajućim `foot` profilom.

---

## Rešavanje problema

| Problem | Moguće rešenje |
|---|---|
| Prazna mapa | Proveriti dostupnost OpenStreetMap pločica i mrežnu konekciju. Ruta i markeri mogu se prikazivati i bez pozadinske mape. |
| Geolokacija zahteva HTTPS | Geolokacija je dostupna na `localhost` ili preko HTTPS konekcije. |
| HTTP 429 pri prijavi | Aktivirano je ograničenje pokušaja prijave. Sačekati ili prilagoditi `LOGIN_RATE_LIMIT`. |
| `login failed` u simulaciji | Proveriti da li je uvezen `seed.sql` i da li PHP API radi na portu 8000. |
| `Connection refused` | Proveriti da li PHP API radi na portu 8000, a Python API na portu 8001. |
| `unrealistic_jump` tokom simulacije | Proveriti `APP_ENV=development` i `ALLOW_SIMULATION=1`, a zatim restartovati Python API. |
| `unrealistic_jump` kod stvarnog GPS-a | Proveriti GPS očitavanja i vrednost `MAX_RUNNER_SPEED`. |
| Pozicije stižu, ali markeri nisu prikazani | Proveriti WebSocket prosleđivanje u Nginx-u, posebno `Upgrade` zaglavlja. |
| HTTP 502 na `/api/` | Proveriti PHP-FPM servis i `fastcgi_pass` konfiguraciju. |
| HTTP 502 na `/gps/` | Proveriti `beostride-gps` servis i njegove logove. |
| Prijava prolazi, ali se korisnik odmah odjavljuje | Proveriti `APP_SECURE_COOKIES=1`, HTTPS i korišćenje istog domena za frontend i API. |
| Problemi u Docker okruženju | Odeljak „Najčešći problemi“ u [README-DOCKER.md](README-DOCKER.md). |
| Hero fotografija nije prikazana | Postaviti fotografiju u `public/images/hero.jpg` ili promeniti putanju u administratorskom panelu. |

Za pregled GPS servisa:

```bash
sudo systemctl status beostride-gps
```

Za pregled njegovih logova:

```bash
sudo journalctl -u beostride-gps -f
```

---

## Dokumentacija projekta

Dodatne informacije o razvoju i organizaciji projekta nalaze se u sledećim datotekama:

| Dokument | Opis |
|---|---|
| [Progress.md](Progress.md) | Pregled trenutnog stanja razvoja, implementiranih funkcionalnosti i preostalih zadataka. |
| [README-DOCKER.md](README-DOCKER.md) | Pokretanje u Docker kontejnerima, domen i HTTPS, demo podaci, simulacija, ažuriranje, rezervne kopije i rešavanje problema. |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Struktura projekta (uključujući Docker fajlove), organizacija koda i smernice za doprinos razvoju. |
| [LICENSE](LICENSE) | MIT licenca. |

---

## Licenca i napomene

Projekat je razvijen u okviru **Hakatona za srednjoškolce 9.0**, kao rad tima **NullPointer**.
Ovaj projekat je objavljen pod MIT licencom.
Kompletan tekst licence i uslovi korišćenja dostupni su u datoteci [LICENSE](LICENSE).
