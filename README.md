# BeoStride

Zvanični sajt i platforma za praćenje uživo za Beogradski maraton. Projekat tima **NullPointer** za **HZS 9.0**.

Javni deo sajta prikazuje informacije o trci, distance, rutu, satnicu, vesti, rezultate i mapu uživo. Prijavljeni korisnici dobijaju aplikaciju za svoju ulogu (trkač, volonter, administrator). Status razvoja je u [Progress.md](Progress.md), a struktura projekta u [CONTRIBUTING.md](CONTRIBUTING.md).

## Sadržaj

1. [Tehnologije](#tehnologije)
2. [Struktura](#struktura)
3. [Zahtevi i instalacija alata](#zahtevi-i-instalacija-alata)
4. [Pokretanje za razvoj](#pokretanje-za-razvoj)
5. [Simulacija uživo](#simulacija-uživo)
6. [Postavljanje na pravi server](#postavljanje-na-pravi-server)
7. [Ažuriranje i bekap](#ažuriranje-i-bekap)
8. [Promenljive okruženja](#promenljive-okruženja)
9. [GPS i geofencing](#gps-i-geofencing)
10. [OpenStreetMap i OSRM](#openstreetmap-i-osrm)
11. [Rešavanje problema](#rešavanje-problema)

## Tehnologije

| Sloj | Tehnologija |
|---|---|
| Frontend | React 19, React Router, Vite, Leaflet + react-leaflet |
| Mape | OpenStreetMap pločice, OSRM za računanje rute, `navigator.geolocation` |
| REST API | PHP 8.1+ (PDO, sesije u bazi) |
| GPS API | Python 3.11+, FastAPI, WebSocket, Shapely + pyproj |
| Baza | MariaDB 10.6+ |

## Struktura

```
database/            schema.sql, seed.sql, migrations/, tools/generate_seed.py
backend/php/         REST API (auth, race, runner, volunteer, emergency, admin)
backend/python-api/  GPS API (positions, geofence, WebSocket, tools/simulate.py)
src/                 React aplikacija
public/              statički fajlovi (slike, favicon)
docs/deploy/         nginx konfiguracija i systemd servis za produkciju
```

## Zahtevi i instalacija alata

Potrebno je: Node.js 20+, PHP 8.1+ sa `pdo_mysql` i `mbstring`, Python 3.11+, MariaDB 10.6+.

Ubuntu / Debian:

```bash
sudo apt update
sudo apt install -y mariadb-server php-cli php-mysql php-mbstring python3 python3-venv python3-pip nodejs npm
```

Provera verzija i PHP ekstenzija:

```bash
node -v && npm -v && php -v && python3 --version && mariadb --version
php -m | grep -E "pdo_mysql|mbstring"
```

Ako je verzija Node.js starija od 20, instalirajte noviju sa [nodejs.org](https://nodejs.org) ili preko `nvm`. Na Windows-u koristite XAMPP (PHP + MariaDB), Node.js i Python instalere; komande su iste, a virtuelno okruženje se aktivira sa `.venv\Scripts\activate`.

## Pokretanje za razvoj

Sajt ima četiri dela: bazu, PHP API, Python GPS API i frontend. Za razvoj pokrećete ih u odvojenim terminalima, iz korena projekta.

### 1. Baza

Pokrenite MariaDB servis (`sudo systemctl start mariadb`), pa uvezite šemu i demo podatke i napravite korisnika baze:

```bash
sudo mariadb --default-character-set=utf8mb4 < database/schema.sql
sudo mariadb --default-character-set=utf8mb4 < database/seed.sql
sudo mariadb -e "CREATE USER 'beostride'@'127.0.0.1' IDENTIFIED BY 'IZABERITE_LOZINKU'; GRANT ALL ON beostride.* TO 'beostride'@'127.0.0.1'; FLUSH PRIVILEGES;"
```

Ako se prijavljujete sa lozinkom, umesto `sudo mariadb` koristite `mariadb -u root -p`.

`schema.sql` briše i ponovo pravi tabele, pa ga ne pokrećite nad bazom sa podacima koje želite da sačuvate. Za postojeću bazu koristite `database/migrations/001_upgrade_existing_database.sql`, koja samo dodaje tabele koje nedostaju.

`seed.sql` sadrži **isključivo demonstracione podatke** (izmišljeni trkači, rezultati, satnica i probna staza od oko 24 km). Oni nisu zvanične informacije o trci. Podatak `demo_data` u tabeli `race_info` uključuje napomenu posetiocima; isključuje se u admin panelu (Informacije o trci). Seed se regeneriše sa `python3 database/tools/generate_seed.py` (potreban je `php` u PATH-u zbog heševa lozinki).

Demo nalozi (lozinke važe samo za razvoj, obrišite ih pre produkcije):

| Uloga | Email | Lozinka |
|---|---|---|
| Admin | admin@beostride.rs | admin123 |
| Trkač | trkac@beostride.rs (i trkac2 do trkac14) | trkac123 |
| Volonter | volonter@beostride.rs (i volonter2 do volonter7) | volonter123 |

### 2. PHP API (terminal 1)

```bash
cd backend/php
cp .env.example .env
nano .env
php -S 127.0.0.1:8000 -t .
```

U `.env` upišite `DB_PASSWORD`. API radi na `http://127.0.0.1:8000`. Brza provera: `curl http://127.0.0.1:8000/race/info.php`.

### 3. Python GPS API (terminal 2)

```bash
cd backend/python-api
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
nano .env
python app.py
```

U `.env` upišite `DB_PASSWORD`. Isto se može pokrenuti i sa `uvicorn app:app --host 127.0.0.1 --port 8001`. API radi na `http://127.0.0.1:8001`. Brza provera: `curl http://127.0.0.1:8001/positions/latest`.

### 4. Frontend (terminal 3)

```bash
npm install
cp .env.example .env
npm run dev
```

Otvorite `http://localhost:5173`. Vite u razvoju prosleđuje `/api` na PHP (8000) i `/gps` (uključujući WebSocket) na Python (8001), pa su kolačići na istom domenu. Fajl `.env` je opcion i za razvoj se ne menja.

Za proveru produkcijske verzije lokalno: `npm run build && npm run preview` (otvara `http://localhost:4173`; `/api` i `/gps` u tom režimu nisu prosleđeni, pa za potpunu proveru koristite `npm run dev`).

### Sve odjednom

| Terminal | Folder | Komanda |
|---|---|---|
| 1 | `backend/php` | `php -S 127.0.0.1:8000 -t .` |
| 2 | `backend/python-api` | `source .venv/bin/activate && python app.py` |
| 3 | koren projekta | `npm run dev` |
| 4 (opciono) | `backend/python-api` | `source .venv/bin/activate && python tools/simulate.py` |

Baza (MariaDB) mora da radi u pozadini.

## Simulacija uživo

Za demonstraciju bez stvarnog GPS-a, kada su baza, PHP API i Python API pokrenuti:

```bash
cd backend/python-api
source .venv/bin/activate
python tools/simulate.py
```

Skripta prijavljuje 14 demo trkača i 7 volontera i šalje njihove pozicije duž rute na svake 2 sekunde; jedan trkač povremeno izlazi sa staze da bi se videlo upozorenje o izlasku sa rute. Zaustavlja se sa `Ctrl+C`.

| Opcija | Podrazumevano | Značenje |
|---|---|---|
| `--speedup` | 3 | Ubrzanje kretanja trkača, bilo koja vrednost veća od 0 (npr. `--speedup 50`) |
| `--interval` | 2 | Razmak slanja pozicija u sekundama |
| `--offroute` | 3 | Redni broj trkača koji izlazi sa rute, `0` isključuje |
| `--duration` | 0 | Trajanje u sekundama, `0` radi dok se ne prekine |
| `--php` | `http://127.0.0.1:8000` | Adresa PHP API-ja |
| `--gps` | `http://127.0.0.1:8001` | Adresa GPS API-ja |

Primeri:

```bash
python tools/simulate.py --speedup 20
python tools/simulate.py --speedup 100 --duration 120
python tools/simulate.py --offroute 0
```

Šta gledati: `http://localhost:5173/live` (markeri se pomeraju po ruti), prijava kao `volonter@beostride.rs` pa `/volunteer/live` (upozorenje o izlasku sa rute), prijava kao `trkac@beostride.rs` za lični prikaz.

Simulirane pozicije su označene i server za njih ne primenjuje proveru nerealnih skokova, pa ubrzanje nije ograničeno. To radi kada je `ALLOW_SIMULATION=1`, što je u razvoju podrazumevano (`APP_ENV=development`). U produkciji (`APP_ENV=production`) je isključeno i server odbija svaku simuliranu poziciju. Ako ste ranije imali `.env` bez ovih linija, dodajte `APP_ENV=development` i `ALLOW_SIMULATION=1` i restartujte Python API.

## Postavljanje na pravi server

Opisan je Ubuntu/Debian server sa domenom, nginx-om i HTTPS-om. HTTPS je obavezan jer geolokacija u pretraživaču radi samo preko HTTPS-a. U primerima zamenite `beostride.example` stvarnim domenom.

### 1. Paketi na serveru

```bash
sudo apt update
sudo apt install -y nginx mariadb-server php-fpm php-mysql php-mbstring python3 python3-venv python3-pip certbot python3-certbot-nginx
```

Node.js je potreban samo ako gradite frontend na serveru. Inače ga gradite na svom računaru (korak 4).

### 2. Fajlovi na server

Sa svog računara, iz korena projekta (bez `node_modules`, `.env` i `.venv`):

```bash
rsync -av --exclude node_modules --exclude dist --exclude .git --exclude '.env' --exclude .venv --exclude __pycache__ ./ korisnik@server:/var/www/beostride/
```

Bez `rsync`-a možete otpremiti ZIP projekta pa ga raspakovati u `/var/www/beostride`.

```bash
sudo mkdir -p /var/www/beostride
sudo chown -R www-data:www-data /var/www/beostride
```

### 3. Baza

```bash
sudo mariadb --default-character-set=utf8mb4 < /var/www/beostride/database/schema.sql
sudo mariadb -e "CREATE USER 'beostride'@'127.0.0.1' IDENTIFIED BY 'JAKA_LOZINKA'; GRANT ALL ON beostride.* TO 'beostride'@'127.0.0.1'; FLUSH PRIVILEGES;"
```

U produkciji ne uvozite `seed.sql` osim ako želite demo podatke. Bez njega nema ni admin naloga, pa ga napravite ručno: registrujte nalog preko sajta, pa mu u bazi promenite ulogu:

```bash
sudo mariadb beostride -e "UPDATE users SET role='admin' WHERE email='vas@email.rs';"
```

Ako ipak uvezete `seed.sql`, obrišite demo naloge i promenite lozinke pre javnog puštanja.

### 4. Frontend (izvoz za pravi server)

Na svom računaru ili na serveru:

```bash
npm ci
npm run build
```

Rezultat je folder `dist/` sa statičkim fajlovima. Ako gradite na svom računaru, otpremite ga:

```bash
rsync -av --delete dist/ korisnik@server:/var/www/beostride/dist/
```

Za podrazumevani raspored (`/api` i `/gps` na istom domenu preko nginx-a) `.env` nije potreban. Adrese ili sopstveni tile server menjate u `.env` pre `npm run build`: `VITE_PHP_API_URL`, `VITE_GPS_API_URL`, `VITE_OSRM_URL`, `VITE_OSM_TILE_URL`.

### 5. PHP API

```bash
cd /var/www/beostride/backend/php
sudo -u www-data cp .env.example .env
sudo -u www-data nano .env
```

Podesite:

```
DB_PASSWORD=JAKA_LOZINKA
APP_ENV=production
APP_SECURE_COOKIES=1
CORS_ALLOWED_ORIGINS=https://beostride.example
```

PHP se servira preko `php-fpm`-a; poseban proces ne pokrećete.

### 6. Python GPS API kao servis

```bash
cd /var/www/beostride/backend/python-api
sudo -u www-data python3 -m venv .venv
sudo -u www-data .venv/bin/pip install -r requirements.txt
sudo -u www-data cp .env.example .env
sudo -u www-data nano .env
```

Podesite:

```
APP_ENV=production
ALLOW_SIMULATION=0
DB_PASSWORD=JAKA_LOZINKA
CORS_ALLOWED_ORIGINS=https://beostride.example
```

Instalirajte servis iz `docs/deploy/beostride-gps.service`:

```bash
sudo cp /var/www/beostride/docs/deploy/beostride-gps.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now beostride-gps
sudo systemctl status beostride-gps
```

Pokrećite samo jedan proces (bez `--workers`), jer WebSocket veze i stanje alarma žive u memoriji servisa. Logovi: `sudo journalctl -u beostride-gps -f`.

### 7. nginx i HTTPS

```bash
sudo cp /var/www/beostride/docs/deploy/nginx.conf /etc/nginx/sites-available/beostride
sudo nano /etc/nginx/sites-available/beostride
```

Zamenite `beostride.example` svojim domenom. Proverite da se putanja `fastcgi_pass` poklapa sa vašom PHP verzijom (`ls /run/php/`; ako nema `php-fpm.sock`, upišite npr. `unix:/run/php/php8.3-fpm.sock`). Pre izdavanja sertifikata privremeno stavite `listen 80;` umesto `listen 443 ssl http2;` i izbrišite `ssl_certificate` linije, pa:

```bash
sudo ln -s /etc/nginx/sites-available/beostride /etc/nginx/sites-enabled/beostride
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d beostride.example
```

Certbot dodaje HTTPS i automatsko obnavljanje. Alternativa je da prvo izdate sertifikat (`sudo certbot certonly --nginx -d beostride.example`), pa koristite konfiguraciju iz `docs/deploy/nginx.conf` kakva jeste.

### 8. Provera

```bash
curl -I https://beostride.example/
curl https://beostride.example/api/race/info.php
curl https://beostride.example/gps/positions/latest
sudo systemctl status beostride-gps nginx mariadb php*-fpm
```

Pre javnog puštanja: promenite ili obrišite demo naloge, postavite jaku lozinku baze, `CORS_ALLOWED_ORIGINS` na stvarni domen, `APP_SECURE_COOKIES=1`, `APP_ENV=production`, i proverite da `.env` fajlovi nisu dostupni preko veba (`curl -I https://beostride.example/backend/php/.env` ne sme da vrati 200). `.env` fajlovi se ne komituju.

## Ažuriranje i bekap

Novi kod (frontend):

```bash
npm run build
rsync -av --delete dist/ korisnik@server:/var/www/beostride/dist/
```

Novi kod (backend), nakon otpremanja fajlova:

```bash
cd /var/www/beostride/backend/python-api && sudo -u www-data .venv/bin/pip install -r requirements.txt
sudo systemctl restart beostride-gps
sudo systemctl reload php*-fpm
```

Bekap i vraćanje baze:

```bash
sudo mariadb-dump --single-transaction beostride > beostride-$(date +%F).sql
sudo mariadb beostride < beostride-2026-12-05.sql
```

## Promenljive okruženja

**Frontend (`.env`)**: `VITE_PHP_API_URL` (podrazumevano `/api`), `VITE_GPS_API_URL` (`/gps`), `VITE_OSRM_URL`, `VITE_OSM_TILE_URL`. Čitaju se pri `npm run build` / `npm run dev`.

**PHP (`backend/php/.env`)**: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `APP_ENV`, `APP_SECURE_COOKIES` (1 u produkciji, zahteva HTTPS), `SESSION_TTL_HOURS`, `CORS_ALLOWED_ORIGINS`, `LOGIN_RATE_LIMIT`.

**Python (`backend/python-api/.env`)**: `APP_ENV` (`development` ili `production`), `ALLOW_SIMULATION` (`1` u razvoju, `0` u produkciji), `APP_HOST`, `APP_PORT`, `DB_*`, `PHP_API_URL`, `CORS_ALLOWED_ORIGINS`, `SESSION_COOKIE`, `GPS_UPDATE_INTERVAL`, `GEOFENCE_DISTANCE` (metri), `GEOFENCE_RETURN_FACTOR`, `GEOFENCE_CONSECUTIVE`, `MAX_ACCURACY`, `MAX_RUNNER_SPEED` (m/s), `POSITION_MAX_AGE`.

Promena `.env` fajlova za PHP i Python važi tek posle restarta (PHP ugrađeni server, `python app.py` ili `systemctl restart beostride-gps`).

## GPS i geofencing

- Trkači i volonteri šalju poziciju (`POST /positions`) samo za svoj nalog; server odbija pogrešne koordinate, stare ili buduće vremenske oznake, slabu tačnost i nerealne skokove.
- Pozicije se čuvaju kao poslednja pozicija (`positions`) i istorija (`position_history`), a emituju preko WebSocket-a (`/ws`). Gosti dobijaju samo startne brojeve i deonice, trkači vide ostale anonimno, volonteri i admin vide imena.
- Geofencing meri udaljenost od rute u metrima (UTM 34N, Shapely). Alarm se otvara posle `GEOFENCE_CONSECUTIVE` uzastopnih očitavanja izvan praga, ne ponavlja se dok traje isti izlazak, a zatvara kada trkač uđe u `prag × GEOFENCE_RETURN_FACTOR`. Događaji se čuvaju u `geofence_alerts` i šalju volonterima i adminu.
- Ruta se menja u admin panelu; GPS servis je učitava u roku od minut (ili `POST /geofence/reload` kao admin).

## OpenStreetMap i OSRM

Pločice dolaze sa `tile.openstreetmap.org` uz propisanu atribuciju. To je dozvoljeno za razvoj i manji saobraćaj; za proizvodnju koristite sopstveni ili komercijalni tile server preko `VITE_OSM_TILE_URL` ([politika korišćenja](https://operations.osmfoundation.org/policies/tiles/)). Admin panel računa putanju iz tačaka preko OSRM-a (`VITE_OSRM_URL`). Podrazumevani javni demo server je samo za razvoj, a javni demo obično podržava samo profil vožnje; za pešačku rutu podignite sopstveni OSRM sa `foot` profilom.

## Rešavanje problema

- **Prazna mapa**: pločice nisu dostupne (mreža/blokirano). Ruta i markeri se i dalje crtaju.
- **„Praćenje lokacije zahteva HTTPS”**: geolokacija radi samo na `localhost` ili preko HTTPS-a.
- **429 pri prijavi**: ograničenje pokušaja; sačekajte ili povećajte `LOGIN_RATE_LIMIT` u `backend/php/.env` (simulacija prijavljuje 21 nalog odjednom).
- **`login failed` u simulaciji**: seed nije uvezen ili PHP API nije pokrenut na portu 8000.
- **`Connection refused` u simulaciji**: proverite da PHP radi na 8000 i Python API na 8001.
- **`unrealistic_jump` u simulaciji**: proverite da je u `backend/python-api/.env` `APP_ENV=development` i `ALLOW_SIMULATION=1`, pa restartujte Python API.
- **`unrealistic_jump` kod stvarnog GPS-a**: pozicija se pomerila brže nego što je moguće za trkača; proverite `MAX_RUNNER_SPEED`.
- **Pozicije stižu, a mapa ne prikazuje trkače**: proverite WebSocket (`/gps/ws` u nginx-u mora da prosleđuje `Upgrade` zaglavlja, kao u `docs/deploy/nginx.conf`).
- **502 Bad Gateway na `/api/`**: `php-fpm` ne radi ili je pogrešna putanja `fastcgi_pass`.
- **502 Bad Gateway na `/gps/`**: servis ne radi (`sudo systemctl status beostride-gps`, `journalctl -u beostride-gps`).
- **Prijava prolazi, ali se odmah odjavljuje u produkciji**: proverite `APP_SECURE_COOKIES=1` samo uz HTTPS, i da su front i API na istom domenu.
- **Fotografije**: stavite fotografiju u `public/images/hero.jpg` (ili promenite putanju u admin panelu); do tada hero koristi grafičku kompoziciju.
