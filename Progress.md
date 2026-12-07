# Progress

Rok za predaju: **7. decembar, 23:59**

Stavke su označene samo ako su implementirane i proverene (v. „Testirano” ispod).

## Baza
- [x] Šema (19 tabela), seed sa demo podacima, migracija za postojeću bazu
- [x] Spoljni ključevi, indeksi, unique ograničenja, transakcije u PHP-u

## PHP API
- [x] Registracija, prijava, odjava, sesije u bazi, CSRF token, rate limiting
- [x] Korisnici, trkači, volonteri (CRUD, startni brojevi, deonice)
- [x] Informacije o trci, distance, satnica, rezultati, sponzori, ruta i deonice
- [x] Vesti (nacrt/objavljeno), kontakt forma sa honeypot-om, hitni pozivi sa istorijom

## Python GPS API
- [x] Prijem pozicija sa validacijom i filtriranjem skokova, istorija, statistika
- [x] WebSocket sa autentifikacijom, filtriranjem po ulozi i ponovnim povezivanjem
- [x] Geofencing (Shapely/pyproj), bez ponavljanja alarma, povratak na rutu, događaji u bazi

## Frontend
- [x] Javni sajt: početna, o nama, trke, ruta, satnica, uživo, vesti, rezultati, kontakt, prijava, registracija
- [x] Trkač: GPS praćenje, statistika, najbliži volonteri, sakrivanje trkača, hitno
- [x] Volonter: mapa, upozorenja o izlasku sa rute, preuzimanje i zatvaranje hitnih poziva
- [x] Admin: pregled, korisnici, trkači, volonteri, informacije o trci, ruta (OSRM), vesti, hitni pozivi, poruke
- [x] Favicon je novi logo (isti kao `Logo.jsx`), logo u zaglavlju se prikazuje i na desktopu
- [x] Simulacija uživo radi sa bilo kojim ubrzanjem (`--speedup`), isključuje se u produkciji (`APP_ENV=production`)
- [x] README: pokretanje baze, PHP/Python API-ja i frontenda, simulacija, postavljanje na server, izvoz, bekap
- [x] Navigacija: na desktopu (od 1281 px) kompaktan jedan red u zaglavlju, na telefonu/tabletu pun meni sa Prijavom i Registracijom na vrhu
- [x] Mapa: zumiranje točkićem miša (pored dugmadi `+` i `−`), kontrole mape ne prekrivaju navigacioni meni
- [x] Panel GPS praćenja prikazuje samo stavke koje nisu u redu (ispravni statusi se ne prikazuju)

## Docker i postavljanje na server
- [x] Docker Compose postavka sa zasebnim kontejnerima: `db` (MariaDB 11.4), `php` (PHP-FPM 8.3), `gps` (Python 3.12 / uvicorn), `web` (Nginx) i `certbot`
- [x] Nginx kao jedina javna tačka: statički fajlovi iz `dist/`, `/api` ka PHP-FPM-u, `/gps` ka GPS servisu uz WebSocket
- [x] Baza se inicijalizuje iz `database/schema.sql`; demo podaci su opcioni (`DB_SEED_FILE`), a podaci se čuvaju u Docker volumenu
- [x] Podešavanja kroz jedan `.env` fajl (`.env.docker.example`), bez zasebnih `.env` fajlova u backend direktorijumima
- [x] Domen i HTTPS jednom komandom (`scripts/enable-https.sh DOMEN EMAIL`), Let's Encrypt sertifikat i automatska obnova preko `certbot` kontejnera
- [x] `.gitignore` izuzima `.env` fajlove, sertifikate, privatne ključeve, rezervne kopije baze i zavisnosti
- [x] Dokumentacija: `README-DOCKER.md` (pokretanje, domen i HTTPS, baza, simulacija, ažuriranje, rezervne kopije, rešavanje problema)
- [ ] Automatska obnova sertifikata nije proverena u stvarnom radu (prva obnova se dešava tek kada sertifikatu ostane manje od 30 dana)
- [ ] GPS simulacija unutar `gps` kontejnera (dokumentovana u `README-DOCKER.md`, dozvoljena samo sa `ALLOW_SIMULATION=1`); rad na serveru nije potvrđen

## Testirano
- Svi PHP endpointi (curl): autentifikacija, uloge, CSRF zaštita, validacija, CRUD operacije i hitni pozivi
- GPS API: prijem i odbijanje nevažećih pozicija, WebSocket komunikacija (gost/volonter), geofence izlazak i povratak
- Frontend u Chromium-u (Playwright): sve javne stranice, prijava po ulozi, GPS sa simuliranom lokacijom, admin CRUD, prikaz na 390 px bez horizontalnog skrolovanja i bez grešaka u konzoli
- Zaglavlje u Chromium-u na rezolucijama 1920, 1440, 1366, 1281 i 390 px, sa zatvorenim i otvorenim menijem: bez horizontalnog skrolovanja, Prijava/Registracija vidljive na vrhu otvorenog menija
- `vite build` – uspešno prolazi
- Docker: obe Nginx konfiguracije (HTTP i HTTPS) prolaze `nginx -t`, a `docker-compose.yml` je ispravan YAML
- Docker: `schema.sql` i `seed.sql` se uvoze u MariaDB bez greške, a prijava preko PHP API-ja radi za demo naloge (administrator, trkač, volonter) i vraća JSON
- Docker: postavka pokrenuta na Ubuntu serveru, uz pristup preko domena sa HTTPS-om (Let's Encrypt)
- Struktura projekta navedena u `CONTRIBUTING.md` – proverena i usklađena sa stvarnim fajlovima
- Fotografije maratona su priložene
- Demo ruta: zvanična maratonska staza od 42,195 km
- OSM pločice i javni OSRM server
- Testiranje na fizičkom telefonu sa stvarnim GPS uređajem
- Testiranje ponašanja sistema pod opterećenjem 
