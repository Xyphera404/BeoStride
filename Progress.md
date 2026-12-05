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

## Testirano
- Svi PHP endpointi (curl): autentifikacija, uloge, CSRF, validacija, CRUD, hitni pozivi
- GPS API: prijem, odbijanje nevažećih pozicija, WebSocket (gost/volonter), geofence izlazak i povratak
- Frontend u Chromium-u (Playwright): sve javne stranice, prijava po ulozi, GPS sa lažnom lokacijom, admin CRUD, 390 px bez horizontalnog skrola, bez grešaka u konzoli
- Zaglavlje u Chromium-u na 1920, 1440, 1366, 1281 i 390 px (zatvoren i otvoren meni): bez horizontalnog skrola, Prijava/Registracija na vrhu otvorenog menija
- `vite build` prolazi
- Struktura u `CONTRIBUTING.md` usklađena sa stvarnim fajlovima u projektu

## Poznata ograničenja
- Fotografije maratona nisu priložene (nema ih u projektu); hero koristi grafiku dok se ne doda `public/images/hero.jpg`
- Demo ruta ima oko 24 km, nije zvanična staza od 42,195 km. Zvaničnu rutu treba uneti u admin panelu
- OSM pločice i OSRM javni server nisu bili dostupni iz razvojnog okruženja, pa nisu testirani uživo
- Nije testirano na pravom telefonu sa stvarnim GPS-om niti pod opterećenjem
