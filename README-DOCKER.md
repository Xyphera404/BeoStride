# BeoStride na serveru (Docker + nginx)

| Kontejner | Slika | Uloga |
|---|---|---|
| `web` | nginx | servira `dist/`, prosleđuje `/api` na `php` i `/gps` (sa WebSocketom) na `gps` |
| `php` | php-fpm 8.3 | PHP API (`backend/php`) |
| `gps` | python 3.12 / uvicorn | GPS API + WebSocket (`backend/python-api`) |
| `db` | mariadb 11.4 | baza, podaci u volumenu `db_data` |
| `certbot` | certbot | samo posle uključivanja HTTPS-a, automatski obnavlja sertifikat |

Spolja su otvoreni samo portovi 80 i 443 kontejnera `web`.

## Prvo pokretanje (bez domena, samo IP adresa)

```bash
npm ci
npm run build
cp .env.docker.example .env
nano .env
docker compose up -d --build
docker compose ps
```

U `.env` promeni `DB_PASSWORD` i `DB_ROOT_PASSWORD` pre prvog pokretanja (`openssl rand -hex 24`).
Za `DOMAIN` i `SITE_URL` ostavi `localhost` ili stavi `http://IP_SERVERA`.

Provera: `http://IP_SERVERA/api/race/info.php` vraća JSON, a `http://IP_SERVERA/` otvara sajt.

`dist/` mora da postoji pre `docker compose up`. Posle svake izmene frontenda pokreni samo
`npm run build`, restart nije potreban jer je `dist/` montiran u nginx.
Posle izmene PHP ili Python koda: `docker compose up -d --build php gps`.

## Kasnije: domen i Let's Encrypt

1. Kod registratora domena napravi **A zapis** koji pokazuje na IP adresu servera
   (sačekaj da se DNS propagira, proveri sa `nslookup tvoj-domen.rs`).
2. Na serveru otvori portove 80 i 443.
3. Pokreni:
   ```bash
   scripts/enable-https.sh tvoj-domen.rs tvoj@email.rs
   ```

Skripta sama upiše `DOMAIN`, `SITE_URL`, `SECURE_COOKIES` i `NGINX_MODE` u `.env`, izda sertifikat,
prebaci nginx na HTTPS i pokrene `certbot` kontejner koji obnavlja sertifikat. `web` se
na 12 sati ponovo učitava da bi preuzeo obnovljeni sertifikat. Posle toga ništa ne moraš ručno da radiš.

Ako skripta javi da sertifikat nije izdat, skoro uvek je u pitanju DNS (A zapis još ne pokazuje na server)
ili zatvoren port 80.

Povratak na HTTP: u `.env` stavi `NGINX_MODE=http`, `SECURE_COOKIES=0`, `SITE_URL=http://...`, pa `docker compose up -d`.

Ako je ispred servera već neki drugi proxy (Cloudflare, Traefik...), ne pokreći skriptu. Ostavi
`NGINX_MODE=http`, a u `.env` stavi `SITE_URL=https://tvoj-domen.rs` i `SECURE_COOKIES=1`.

## Baza i demo podaci

Tabele se same prave iz `database/schema.sql` pri prvom pokretanju (prazan volumen `db_data`).

- Demo podaci (trka, ruta, vesti, test nalozi): u `.env` stavi `DB_SEED_FILE=./database/seed.sql`
  pre prvog pokretanja. Ako baza već postoji:
  ```bash
  docker compose exec -T db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD"' < database/seed.sql
  ```
  Demo nalozi: `admin@beostride.rs / admin123`, `trkac@beostride.rs / trkac123`,
  `volonter@beostride.rs / volonter123`. Na pravom serveru ih obriši ili promeni lozinke.
- Admin nalog bez demo podataka: registruj se na sajtu, pa
  ```bash
  docker compose exec -T db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" beostride' \
    <<< "UPDATE users SET role='admin' WHERE email='tvoj@email.rs';"
  ```
- Slike vesti su `.jpg`. Ako je baza napravljena iz starijeg seed-a (sa `.svg`):
  ```bash
  docker compose exec -T db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" beostride' \
    <<< "UPDATE posts SET cover_image = REPLACE(cover_image, '.svg', '.jpg') WHERE cover_image LIKE '/images/cover-%.svg';"
  ```
- Baza od nule: `docker compose down -v` (briše sve podatke), pa `docker compose up -d`.

## Simulacija GPS-a (testiranje)

Treba demo podaci. U `.env`:

```
DB_SEED_FILE=./database/seed.sql
ALLOW_SIMULATION=1
LOGIN_RATE_LIMIT=200
```

Pa `docker compose up -d`, i onda:

```bash
docker compose exec gps python tools/simulate.py --php http://web/api --gps http://web/gps --speedup 20
```

Zaustavljanje: `Ctrl+C`. Brisanje simuliranih pozicija: isto, uz `--delete`.
Sa uključenim HTTPS-om koristi javne adrese: `--php https://tvoj-domen.rs/api --gps https://tvoj-domen.rs/gps`.
Posle testiranja vrati `ALLOW_SIMULATION=0` i `LOGIN_RATE_LIMIT=10`. Ako dobiješ 429:

```bash
docker compose exec -T db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" beostride' <<< "DELETE FROM rate_limits;"
```

## Održavanje

```bash
docker compose logs -f web php gps db
docker compose exec db sh -c 'mariadb-dump -uroot -p"$MARIADB_ROOT_PASSWORD" --single-transaction beostride' > backup-$(date +%F).sql
docker compose down
```

## Najčešći problemi

- Prazna stranica ili 403: nema `dist/`. Pokreni `npm run build`.
- „Neočekivan odgovor servera“: `/api/race/info.php` ne vraća JSON. Pogledaj `docker compose logs php db`.
- Promenio sam DB lozinku, a ne radi: lozinka se upisuje samo pri prvom kreiranju volumena
  (`docker compose down -v` ili ručna promena u MariaDB-u).
- Prijava radi, ali te odmah odjavi: `SECURE_COOKIES=1`, a sajt je na HTTP-u.
- „Uživo“ ne radi: `SITE_URL` mora tačno da odgovara adresi u browseru (protokol i domen).
- Rate limit na prijavi važi za sve korisnike odjednom: ispred je još jedan proxy. U
  `docker/nginx/*.conf.template` dodaj `set_real_ip_from <ip proxy-ja>; real_ip_header X-Forwarded-For;`.
- Slike ne rade, a sajt je u podfolderu: sajt mora da radi na korenu domena.
