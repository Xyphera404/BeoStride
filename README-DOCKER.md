# BeoStride – Docker postavka

Ovaj dokument opisuje pokretanje celog sistema (frontend, PHP API, Python GPS API i baza) u zasebnim Docker kontejnerima, iza Nginx-a, sa opcionim HTTPS-om preko Let's Encrypt sertifikata.

U komandama i primerima koriste se sledeće oznake:

| Oznaka | Značenje |
|---|---|
| `DOMEN` | Mesto za domen, bez `https://` i bez `www` (npr. `beostride.example`) |
| `EMAIL` | Mesto za email adresu koja se prosleđuje Let's Encrypt-u |
| `IP_SERVERA` | Mesto za javnu IP adresu servera |
| `DATUM` | Mesto za datum u nazivu fajla rezervne kopije |

---

## Sadržaj

- [Pregled](#pregled)
- [Fajlovi Docker postavke](#fajlovi-docker-postavke)
- [Preduslovi na serveru](#preduslovi-na-serveru)
- [Prvo pokretanje](#prvo-pokretanje)
- [Promenljive u .env fajlu](#promenljive-u-env-fajlu)
- [Domen i HTTPS](#domen-i-https)
- [Baza i demo podaci](#baza-i-demo-podaci)
- [Simulacija GPS-a](#simulacija-gps-a)
- [Prikaz pozicija na mapi](#prikaz-pozicija-na-mapi)
- [Ažuriranje](#ažuriranje)
- [Održavanje i rezervne kopije](#održavanje-i-rezervne-kopije)
- [Bezbednost i fajlovi koji se ne objavljuju](#bezbednost-i-fajlovi-koji-se-ne-objavljuju)
- [Najčešći problemi](#najčešći-problemi)

---

## Pregled

| Kontejner | Slika | Uloga |
|---|---|---|
| `web` | `nginx:1.27-alpine` | Servira `dist/`, prosleđuje `/api` na `php` i `/gps` (uključujući WebSocket) na `gps` |
| `php` | `php:8.3-fpm-alpine` | PHP REST API (`backend/php`) |
| `gps` | `python:3.12-slim` (uvicorn) | GPS API i WebSocket (`backend/python-api`) |
| `db` | `mariadb:11.4` | Baza podataka, trajno smeštena u Docker volumen `db_data` |
| `certbot` | `certbot/certbot` | Pokreće se tek nakon uključivanja HTTPS-a i automatski obnavlja sertifikat |

Spolja su dostupni isključivo portovi 80 i 443 kontejnera `web`. Baza, PHP i GPS servis dostupni su samo unutar Docker mreže.

Frontend se ne gradi unutar Docker-a. Izgrađeni direktorijum `dist/` montira se u `web` kontejner, pa izmena frontenda zahteva samo `npm run build`, bez ponovnog građenja slika.

---

## Fajlovi Docker postavke

| Fajl | Opis |
|---|---|
| `docker-compose.yml` | Definicija servisa `db`, `php`, `gps`, `web` i `certbot` |
| `.env.docker.example` | Primer podešavanja; kopira se u `.env` |
| `.dockerignore` | Izuzima `node_modules`, `.env`, `.venv`, `dist`, `certbot` i sličan sadržaj iz konteksta građenja |
| `docker/php/Dockerfile` | PHP-FPM 8.3 sa ekstenzijom `pdo_mysql`; kopira `backend/php` |
| `docker/php/zzz-env.conf` | Podešava `clear_env = no`, da PHP-FPM može da čita promenljive okruženja |
| `docker/gps/Dockerfile` | Python 3.12 i uvicorn; pokreće se kao korisnik bez administratorskih prava |
| `docker/nginx/app.conf` | Zajednička pravila: statički fajlovi, keširanje, `/api` ka PHP-FPM-u, `/gps` ka GPS servisu |
| `docker/nginx/http.conf.template` | HTTP server blok (`NGINX_MODE=http`) |
| `docker/nginx/https.conf.template` | HTTPS server blok sa preusmeravanjem sa HTTP-a (`NGINX_MODE=https`) |
| `docker/nginx/reload.sh` | Ponovo učitava Nginx na svakih 12 sati radi preuzimanja obnovljenog sertifikata |
| `docker/db/00-empty.sql` | Prazan SQL fajl koji se koristi kada demo podaci nisu uključeni |
| `scripts/enable-https.sh` | Prelazak na domen i HTTPS jednom komandom |
| `certbot/conf/`, `certbot/www/` | Sertifikati i ACME provera; sadržaj se ne objavljuje u repozitorijumu |

---

## Preduslovi na serveru

Na serveru su potrebni samo Docker i Node.js. PHP, Python, MariaDB i Nginx rade unutar kontejnera i ne instaliraju se zasebno.

| Alat | Namena |
|---|---|
| Docker Engine i Compose plugin | Pokretanje svih kontejnera (`docker compose`) |
| Node.js 22 (ili 20.19+) | Samo za `npm run build`; frontend se može izgraditi i lokalno, pa preneti zajedno sa `dist/` |
| Otvoreni portovi 80 i 443 (i 22 za SSH) | Pristup sajtu i izdavanje sertifikata |

Preporučuje se server sa najmanje 2 GB RAM-a.

Instalacija Dockera na Ubuntu / Debian:

```bash
sudo apt update
sudo apt install -y curl unzip ca-certificates
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
```

Nakon `usermod` potrebna je nova prijava na server (ili `newgrp docker`), da bi se komande izvršavale bez `sudo`. Provera:

```bash
docker --version
docker compose version
```

Instalacija Node.js 22:

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
```

Firewall na serveru (ako postoji) mora da dozvoli portove 22, 80 i 443. Za `ufw`:

```bash
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

Na sistemima sa `firewalld` (Rocky, Alma, CentOS, Fedora):

```bash
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload
```

Provajderi servera (AWS, Hetzner, DigitalOcean, Oracle Cloud i slični) obično imaju i sopstveni firewall izvan servera, u kome takođe moraju biti dozvoljeni portovi 22, 80 i 443.

---

## Prvo pokretanje

Prvo pokretanje radi bez domena, preko IP adrese servera i HTTP-a.

```bash
npm ci
npm run build
cp .env.docker.example .env
nano .env
docker compose up -d --build
docker compose ps
```

U `.env` fajlu potrebno je postaviti `DB_PASSWORD` i `DB_ROOT_PASSWORD` **pre prvog pokretanja**. Lozinke se mogu generisati komandom:

```bash
openssl rand -hex 24
```

Preporučuje se `-hex` oblik, jer sadrži samo slova i cifre. Specijalni znaci (posebno `$`) u `.env` fajlu mogu biti pogrešno protumačeni.

Za `DOMAIN` i `SITE_URL` ostaje `localhost`, ili se koristi adresa `http://IP_SERVERA`. Vrednost `SITE_URL` mora tačno da odgovara adresi koja se otvara u pregledaču (protokol i domen ili IP adresa), jer GPS servis odbija WebSocket zahteve čiji se `Origin` ne poklapa.

Provera ispravnosti:

- `http://IP_SERVERA/api/race/info.php` vraća JSON odgovor,
- `http://IP_SERVERA/` otvara sajt.

`dist/` mora da postoji pre `docker compose up`, inače Nginx nema šta da servira.

---

## Promenljive u .env fajlu

| Promenljiva | Podrazumevano | Opis |
|---|---|---|
| `DOMAIN` | `localhost` | Mesto za domen; koristi se kao `server_name` i za putanju sertifikata |
| `SITE_URL` | `http://localhost` | Javna adresa sajta, bez kose crte na kraju; koristi se kao dozvoljeni CORS i WebSocket izvor |
| `NGINX_MODE` | `http` | `http` ili `https`; bira šablon Nginx konfiguracije |
| `HTTP_PORT` | `80` | Port na hostu za HTTP |
| `HTTPS_PORT` | `443` | Port na hostu za HTTPS |
| `SECURE_COOKIES` | `0` | `1` samo kada sajt radi preko HTTPS-a |
| `DB_NAME` | `beostride` | Naziv baze |
| `DB_USER` | `beostride` | Korisnik aplikacije u bazi |
| `DB_PASSWORD` | (obavezno) | Lozinka korisnika aplikacije |
| `DB_ROOT_PASSWORD` | (obavezno) | Root lozinka MariaDB-a |
| `DB_SEED_FILE` | prazno | Prazno za čistu bazu, ili `./database/seed.sql` za demo podatke (samo pri prvom pokretanju baze) |
| `SESSION_TTL_HOURS` | `12` | Trajanje sesije |
| `LOGIN_RATE_LIMIT` | `10` | Broj pokušaja prijave po IP adresi u 15 minuta |
| `ALLOW_SIMULATION` | `0` | `1` dozvoljava GPS simulaciju (samo za testiranje) |
| `COMPOSE_PROFILES` | (nije postavljeno) | Postavlja ga `scripts/enable-https.sh` na `https`, čime se uključuje `certbot` |

Kontejnerima `php` i `gps` se `APP_ENV=production` i `CORS_ALLOWED_ORIGINS` (iz `SITE_URL`) prosleđuju direktno iz `docker-compose.yml`, pa zasebni `.env` fajlovi u `backend/php` i `backend/python-api` nisu potrebni.

Nakon izmene `.env` fajla, kontejneri se ponovo kreiraju komandom:

```bash
docker compose up -d
```

---

## Domen i HTTPS

### Priprema

1. Kod registratora domena (ili servisa za besplatne DNS adrese) pravi se **A zapis** koji pokazuje na IP adresu servera:

   | Tip | Host | Vrednost |
   |---|---|---|
   | A | `@` | `IP_SERVERA` |

   Ukoliko se koristi Cloudflare, zapis mora biti u režimu „DNS only“ dok se sertifikat ne izda.

2. Provera da DNS pokazuje na server (propagacija može trajati od nekoliko minuta do nekoliko sati):

   ```bash
   nslookup DOMEN
   ```

   Odgovor mora da sadrži `IP_SERVERA`.

3. Portovi 80 i 443 moraju biti otvoreni (v. [Preduslovi na serveru](#preduslovi-na-serveru)).

4. Sajt već radi preko HTTP-a, a `dist/` postoji.

### Uključivanje HTTPS-a

Iz korenskog direktorijuma projekta:

```bash
scripts/enable-https.sh DOMEN EMAIL
```

Primer sa izmišljenim vrednostima: `scripts/enable-https.sh beostride.example admin@beostride.example`.

Ako skripta nema pravo izvršavanja ili je fajl izgubio oznaku „izvršni“ pri raspakivanju:

```bash
bash scripts/enable-https.sh DOMEN EMAIL
```

Skripta:

- upisuje u `.env` vrednosti `DOMAIN`, `SITE_URL=https://DOMEN` i `SECURE_COOKIES=1`,
- pokreće sistem i izdaje sertifikat preko `certbot` kontejnera (provera preko `/.well-known/acme-challenge/`),
- tek nakon uspešnog izdavanja prebacuje `NGINX_MODE` na `https` i postavlja `COMPOSE_PROFILES=https`,
- ponovo kreira kontejnere (`docker compose up -d`), tako da `web`, `php` i `gps` preuzimaju nove vrednosti.

Ručni restart nakon skripte nije potreban. Ostale vrednosti u `.env` fajlu (lozinke, `DB_SEED_FILE`, `ALLOW_SIMULATION`, `LOGIN_RATE_LIMIT`) skripta ne menja.

Ako izdavanje sertifikata ne uspe, skripta se zaustavlja, a `NGINX_MODE` ostaje `http`. Najčešći uzroci su DNS koji još ne pokazuje na server i zatvoren port 80. Nakon otklanjanja uzroka skripta se može bezbedno pokrenuti ponovo. Dok je sajt na HTTP-u, a `SITE_URL` i `SECURE_COOKIES` već imaju HTTPS vrednosti, prijava ne drži sesiju; u tom slučaju je potrebno ponoviti skriptu ili privremeno vratiti `SITE_URL=http://IP_SERVERA` i `SECURE_COOKIES=0`.

### Napomene o sertifikatu

- Sertifikat važi samo za `DOMEN`, ne i za `www.DOMEN`. Za `www` je potreban zaseban zapis preusmeravanja kod registratora ili proširenje skripte i Nginx konfiguracije.
- Sertifikat je smešten u `certbot/conf/live/DOMEN/` (`fullchain.pem` je javni lanac, `privkey.pem` je privatni ključ). Stvarni fajlovi nalaze se u `certbot/conf/archive/DOMEN/`, a `live/` sadrži simboličke veze. Podaci o nalogu su u `certbot/conf/accounts/`. Fajlove je napravio root unutar kontejnera, pa se za pregled koristi `sudo ls certbot/conf/live`.
- Obnova je automatska: kontejner `certbot` proverava sertifikat dva puta dnevno i obnavlja ga kada mu ostane manje od 30 dana (važi 90 dana). Nginx se ponovo učitava na 12 sati radi preuzimanja novog sertifikata.
- Provera stanja sertifikata:

  ```bash
  docker compose run --rm --entrypoint certbot certbot certificates
  ```

- Email adresa se ne objavljuje na sajtu i ne nalazi se u samom sertifikatu. U javnim Certificate Transparency evidencijama vidljiv je domen, ne email. Let's Encrypt je 4. juna 2025. prestao da šalje email obaveštenja o isteku sertifikata, pa se ispravnost obnove proverava preko `docker compose logs certbot`.
- Besplatni poddomeni (servisi dinamičkog DNS-a) dele ograničenja izdavanja Let's Encrypt-a sa ostalim korisnicima istog osnovnog domena. Greška „rate limit“ u tom slučaju ne potiče iz ove postavke.
- Folder `certbot/conf/` ne sme da se briše; bez njega Nginx u HTTPS režimu ne može da se pokrene dok se sertifikat ponovo ne izda.

### Povratak na HTTP

U `.env`: `NGINX_MODE=http`, `SECURE_COOKIES=0`, `SITE_URL=http://DOMEN`, zatim `docker compose up -d`.

### Drugi proxy ispred servera

Ukoliko je ispred servera već postavljen drugi proxy (Cloudflare, Traefik i slično) koji upravlja HTTPS-om, skripta se ne koristi. `NGINX_MODE` ostaje `http`, a u `.env` se postavljaju `SITE_URL=https://DOMEN` i `SECURE_COOKIES=1`.

---

## Baza i demo podaci

Tabele se same prave iz `database/schema.sql` pri prvom pokretanju, dok je volumen `db_data` prazan.

**Demo podaci** (trka, ruta, vesti, test nalozi): u `.env` se pre prvog pokretanja postavlja `DB_SEED_FILE=./database/seed.sql` (bez navodnika). Ako baza već postoji, vrednost se ignoriše, a seed se učitava ručno:

```bash
docker compose exec -T db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD"' < database/seed.sql
```

Seed briše postojeći sadržaj tabela. Demo nalozi su `admin@beostride.rs / admin123`, `trkac@beostride.rs / trkac123` i `volonter@beostride.rs / volonter123`; namenjeni su isključivo testiranju i na produkcionom serveru se brišu ili im se menjaju lozinke.

**Administrator bez demo podataka:** nalog se registruje na sajtu, zatim se uloga menja u bazi (`EMAIL` je mesto za email adresu registrovanog naloga):

```bash
docker compose exec -T db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" beostride' \
  <<< "UPDATE users SET role='admin' WHERE email='EMAIL';"
```

**Slike vesti** koriste `.jpg` fajlove. Ukoliko je baza napravljena iz starijeg seed-a sa `.svg` putanjama:

```bash
docker compose exec -T db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" beostride' \
  <<< "UPDATE posts SET cover_image = REPLACE(cover_image, '.svg', '.jpg') WHERE cover_image LIKE '/images/cover-%.svg';"
```

**Starija šema:** ako je baza napravljena iz starije verzije `schema.sql`, tabele koje nedostaju dodaje migracija:

```bash
docker compose exec -T db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" beostride' < database/migrations/001_upgrade_existing_database.sql
```

**Baza od nule** (briše sve podatke):

```bash
docker compose down -v
docker compose up -d
```

---

## Simulacija GPS-a

Simulacija prijavljuje demo trkače i volontere i šalje njihove pozicije duž rute. Potrebni su demo podaci i sledeće vrednosti u `.env`:

```
DB_SEED_FILE=./database/seed.sql
ALLOW_SIMULATION=1
LOGIN_RATE_LIMIT=200
```

`LOGIN_RATE_LIMIT` mora biti povećan, jer se skripta prijavljuje sa 21 nalogom sa iste IP adrese, a podrazumevano je dozvoljeno 10 prijava u 15 minuta. Nakon izmene `.env` fajla: `docker compose up -d`.

Pokretanje unutar `gps` kontejnera (adrese su namerno iste za oba parametra, a `--php` mora da završava sa `/api`):

```bash
docker compose exec gps python tools/simulate.py --php http://web/api --gps http://web/gps --speedup 20
```

Zaustavljanje je sa `Ctrl+C`. Brisanje simuliranih pozicija i upozorenja: ista komanda uz `--delete`.

Kada je uključen HTTPS, `web` preusmerava HTTP na HTTPS, pa se koriste javne adrese:

```bash
docker compose exec gps python tools/simulate.py --php https://DOMEN/api --gps https://DOMEN/gps --speedup 20
```

Ako se prijava odbija sa statusom 429, brojači pokušaja se brišu:

```bash
docker compose exec -T db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" beostride' <<< "DELETE FROM rate_limits;"
```

Nakon testiranja vraćaju se `ALLOW_SIMULATION=0` i `LOGIN_RATE_LIMIT=10`, pa `docker compose up -d`. Uključena simulacija na produkcionom serveru omogućava prihvatanje lažnih pozicija.

---

## Prikaz pozicija na mapi

Pozicija trkača ili volontera ostaje na mapi dok server ne prestane da prima nova očitavanja. Nakon toga pozicija se uklanja posle `POSITION_MAX_AGE` sekundi (podrazumevano 300, odnosno 5 minuta).

U Docker postavci ova vrednost nije prosleđena kroz `docker-compose.yml`, pa važi podrazumevana. Za promenu se u servis `gps` dodaje `POSITION_MAX_AGE` u listu `environment`, nakon čega se pokreće `docker compose up -d`. Prekratka vrednost (ispod 30 sekundi) može da sakrije trkače sa privremeno slabim signalom ili zaključanim ekranom.

---

## Ažuriranje

| Izmena | Potrebna radnja |
|---|---|
| Frontend (`src/`, `public/`) | `npm run build` (restart nije potreban, jer je `dist/` montiran); u pregledaču tvrdo osvežavanje `Ctrl+Shift+R` |
| PHP ili Python kod | `docker compose up -d --build php gps` |
| `.env` fajl | `docker compose up -d` |
| Nginx konfiguracija (`docker/nginx/`) | `docker compose up -d --force-recreate web` |
| Šema baze | Pogledati [Baza i demo podaci](#baza-i-demo-podaci); `schema.sql` se izvršava samo pri prvom kreiranju volumena |

Logo i favicon: favicon je `public/favicon.svg`, a logo u zaglavlju je komponenta `src/components/Logo.jsx`. Nakon izmene potrebno je `npm run build`, a broj verzije u `index.html` (`favicon.svg?v=`) povećava se zbog keširanja u pregledaču.

---

## Održavanje i rezervne kopije

Stanje i logovi:

```bash
docker compose ps
docker compose logs -f web php gps db
```

Rezervna kopija baze:

```bash
docker compose exec db sh -c 'mariadb-dump -uroot -p"$MARIADB_ROOT_PASSWORD" --single-transaction beostride' > backup-$(date +%F).sql
```

Vraćanje iz rezervne kopije (`DATUM` je mesto za datum iz naziva fajla):

```bash
docker compose exec -T db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" beostride' < backup-DATUM.sql
```

Zaustavljanje i uklanjanje:

```bash
docker compose down        # zaustavlja kontejnere, podaci ostaju
docker compose down -v     # briše i volumen sa bazom (neopozivo)
```

Prilikom selidbe na drugi server dovoljno je preneti projekat i rezervnu kopiju baze, a sertifikat se izdaje ponovo pomoću `scripts/enable-https.sh`. Ako se prenosi `certbot/conf/`, kopira se uz `sudo`, radi očuvanja vlasništva.

---

## Bezbednost i fajlovi koji se ne objavljuju

`.gitignore` izuzima sledeće i ono se ne sme dodavati u repozitorijum:

- `.env` i svi `.env.*` fajlovi (osim `.env.example` i `.env.docker.example`), uključujući `backend/php/.env` i `backend/python-api/.env`,
- `certbot/conf/*` i `certbot/www/*` (privatni ključ i podaci o Let's Encrypt nalogu), kao i fajlovi `*.pem`, `*.key`, `*.crt` i slični,
- rezervne kopije baze (`backup-*.sql`, `*.sql.gz`), arhive (`*.zip`, `*.tar.gz`) i logovi,
- `node_modules/`, `dist/`, `.venv/`, `__pycache__/`.

U repozitorijumu ostaju samo prazni `.gitkeep` fajlovi u `certbot/`, da bi direktorijumi postojali nakon kloniranja.

Ako je neki od ovih fajlova već bio praćen, `.gitignore` ga ne uklanja iz istorije. Provera i uklanjanje iz praćenja (fajl ostaje na disku):

```bash
git ls-files | grep -E "\.env$|certbot/conf|\.pem$|\.key$"
git rm -r --cached certbot/conf
git commit -m "ukloni osetljive fajlove iz praćenja"
```

Privatni ključ ili `.env` koji su jednom završili u javnom repozitorijumu smatraju se kompromitovanim: izdaje se novi sertifikat (`scripts/enable-https.sh` pravi novi ključ) i menjaju se sve lozinke.

Dodatne mere:

- Baza nema objavljen port, i `ports` se ne dodaje servisu `db`.
- `SECURE_COOKIES=1` ostaje uključen dok sajt radi preko HTTPS-a.
- Demo nalozi iz `seed.sql` uklanjaju se pre javnog puštanja.
- Na produkcionom serveru `ALLOW_SIMULATION` ostaje `0`.

---

## Najčešći problemi

| Problem | Uzrok i rešenje |
|---|---|
| Prazna stranica ili greška 403 | `dist/` ne postoji ili je prazan. Potrebno je pokrenuti `npm run build`. |
| „Neočekivan odgovor servera“ pri prijavi | `/api/race/info.php` ne vraća JSON. Uzrok se traži u `docker compose logs php db`. |
| `permission denied ... docker.sock` | Korisnik nije u grupi `docker` ili nova prijava nije izvršena. Rešenje: `sudo usermod -aG docker $USER`, zatim `newgrp docker` ili ponovna prijava. |
| `Permission denied` pri pokretanju `scripts/enable-https.sh` | Fajl nema oznaku „izvršni“. Rešenje: `chmod +x scripts/enable-https.sh` ili pokretanje preko `bash scripts/enable-https.sh DOMEN EMAIL`. |
| `ufw: command not found` | Na sistemu nema `ufw`. Koristi se `firewalld` (v. [Preduslovi na serveru](#preduslovi-na-serveru)) ili samo firewall provajdera servera. |
| Sertifikat nije izdat | DNS (A zapis) još ne pokazuje na server ili je zatvoren port 80. Nakon otklanjanja uzroka skripta se pokreće ponovo. |
| Email za Let's Encrypt odbijen | Vrednost `EMAIL` mora da ima oblik `ime@domen`. |
| Promenjena DB lozinka, a baza je ne prihvata | Lozinka se upisuje samo pri prvom kreiranju volumena. Rešenje: `docker compose down -v` (briše podatke) ili ručna promena lozinke u MariaDB-u. |
| Prijava uspe, ali se korisnik odmah odjavljuje | `SECURE_COOKIES=1` dok sajt radi preko HTTP-a, ili `SITE_URL` ne odgovara adresi u pregledaču. |
| „Uživo“ ne prikazuje pozicije | `SITE_URL` mora tačno da odgovara adresi u pregledaču (protokol i domen). GPS servis odbija zahteve sa drugačijim `Origin`-om. |
| `JSONDecodeError` u `simulate.py` | Adresa u `--php` ne završava sa `/api`, pa Nginx vraća stranicu sajta umesto JSON-a. |
| `Connection refused` u `simulate.py` | Skripta je pokrenuta van kontejnera sa podrazumevanim adresama (`127.0.0.1:8000`). Pokreće se preko `docker compose exec gps ...`. |
| HTTP 429 pri prijavi | Dostignut je `LOGIN_RATE_LIMIT`. Brojači se brišu komandom iz odeljka [Simulacija GPS-a](#simulacija-gps-a). |
| Ograničenje prijava važi za sve korisnike odjednom | PHP vidi IP adresu proxy-ja ispred servera. U `docker/nginx/*.conf.template` dodaje se `set_real_ip_from` sa adresom proxy-ja i `real_ip_header X-Forwarded-For`. |
| Slike se ne učitavaju | Sajt mora da radi na korenu domena (ne u podfolderu), a `index.html` mora biti direktno u `dist/`, bez dodatnog ugnežđenog `dist/dist`. |
| Slika vesti je prazna | Baza sadrži stare `.svg` putanje. Rešenje je komanda iz odeljka [Baza i demo podaci](#baza-i-demo-podaci). |
