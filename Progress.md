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
- Svi PHP endpointi (curl): autentifikacija, uloge, CSRF zaštita, validacija, CRUD operacije i hitni pozivi
- GPS API: prijem i odbijanje nevažećih pozicija, WebSocket komunikacija (gost/volonter), geofence izlazak i povratak
- Frontend u Chromium-u (Playwright): sve javne stranice, prijava po ulozi, GPS sa simuliranom lokacijom, admin CRUD, prikaz na 390 px bez horizontalnog skrolovanja i bez grešaka u konzoli
- Zaglavlje u Chromium-u na rezolucijama 1920, 1440, 1366, 1281 i 390 px, sa zatvorenim i otvorenim menijem: bez horizontalnog skrolovanja, Prijava/Registracija vidljive na vrhu otvorenog menija
- `vite build` – uspešno prolazi
- Struktura projekta navedena u `CONTRIBUTING.md` – proverena i usklađena sa stvarnim fajlovima
- Fotografije maratona: provereno da nisu priložene u projektu; hero sekcija koristi privremenu grafiku dok se ne doda `public/images/hero.jpg`
- Demo ruta: provereno da ima približno 24 km i da nije zvanična maratonska staza od 42,195 km; zvanična ruta može se uneti kroz admin panel
- OSM pločice i javni OSRM server: provereno da nisu bili dostupni iz razvojnog okruženja, zbog čega testiranje uživo nije bilo moguće
- Testiranje na fizičkom telefonu sa stvarnim GPS uređajem – nije sprovedeno
- Testiranje ponašanja sistema pod opterećenjem – nije sprovedeno
