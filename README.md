# BeoStride

Projekat tima **NullPointer** za **Hakaton za srednjoškolce (HZS 9.0)**.

Trenutni status razvoja vodimo u [Progress.md](Progress.md).

---

## Tim NullPointer

| Ime | Uloga |
|---|---|
| Marko Krstić | Kapiten, backend |
| Milenko Petaković | Dizajner |
| Jovan Radulović | Frontend |

---

## Ideja

Na velikim trkama svako vidi samo svoj deo priče. Trkač ne zna gde je u odnosu na ostale, volonter na deonici ne zna ko mu stiže, a publika čeka na cilju bez ikakvih informacija.

BeoStride to spaja u jednu aplikaciju. Sve se vrti oko mape sa GPS pozicijama, a svaka uloga vidi samo ono što joj treba.

To je jedna web aplikacija sa dva tipa stranica:

1. **Javne stranice**: dostupne svima, bez prijave (informacije o maratonu, ruta, kontakt, mapa za goste).
2. **Zaštićene stranice**: dostupne samo prijavljenim korisnicima, prema ulozi (mape uživo, lični prosek, hitna pomoć, admin panel).

---

## Uloge

| Uloga | Šta radi |
|---|---|
| **Gost** | Bez naloga, vidi mapu svih trkača i volontera i javne informacije |
| **Trkač** | Vidi svoju poziciju i rutu, može da sakrije ostale trkače, vidi svoj prosek u poređenju sa ostalima |
| **Volonter** | Vidi ostale volontere i sve trkače, prati ko je izašao sa rute, šalje i prima hitne pozive |
| **Admin** | Upravlja korisnicima, trkačima, volonterima, rutom i informacijama o trci |

---

## Funkcionalnosti

### Autentifikacija i autorizacija

- registracija i prijava
- uloge: admin, trkač, volonter (gost ne zahteva nalog)
- pristup stranicama i podacima prema ulozi
- sesija sačuvana u localStorage / sessionStorage

### Javne stranice (bez prijave)

- **Početna (hero)**: naslovna sa osnovnim informacijama o trci
- **O maratonu**: o događaju i o nama
- **Putanja**: prikaz rute maratona na mapi
- **Info**: vremena održavanja, prosek posle trke i prosek tokom trke
- **Kontakt**: forma sa više tipova polja (tekst, radio, checkbox, select) i JavaScript validacijom
- **Mapa za goste**: pregled svih trkača i volontera, bez ličnih podataka
- **Login / registracija**
- **Navigacija**: putanja ka svakoj stranici iz UI-a

### Zaštićene stranice (za prijavljene)

**Mapa trkača** (trkač)
- sopstvena GPS pozicija uživo
- mapa puta sa rutom
- ostali trkači, sa dugmetom za sakrivanje
- volonteri duž rute

**Mapa volontera** (volonter)
- ostali volonteri i svi trkači
- obaveštenje kad trkač izađe sa rute (izlaz sa mape)

**Lični info** (trkač)
- sopstveni prosek (tempo, brzina)
- poređenje sa prosekom svih trkača
- volonteri nemaju ovu stranicu, ne treba im

**Hitna pomoć** (trkač i volonter)
- trkač ili volonter označi svoju poziciju kao hitan slučaj
- poziv se odmah prikazuje volonterima na mapi, sa pozicijom
- status poziva: poslat, preuzet, zatvoren

### Admin panel (CRUD, samo admin)

- **Korisnici**: dodavanje, izmena, brisanje, dodela uloge
- **Trkači**: evidencija, startni brojevi
- **Volonteri**: evidencija, deonice, kontakt
- **Informacije o trci**: termini, tekstovi, rezultati i proseci
- **Hitni pozivi**: pregled svih poziva i zatvaranje

### Opšte

- responzivan dizajn na svim stranicama
- raspored elemenata flexbox-om i grid-om
- eksterni API za mape
- baza podataka sa više povezanih tabela

---

## Baza podataka

Relaciona baza (bar dve tabele, planiramo više):

| Tabela | Sadržaj |
|---|---|
| `users` | nalog, lozinka (hash), uloga |
| `runners` | startni broj, vreme starta, prosek |
| `volunteers` | deonica, kontakt |
| `positions` | GPS pozicije (korisnik, vreme, koordinate) |
| `emergencies` | hitni pozivi (ko, gde, kada, status) |
| `race_info` | vremena održavanja, tekstovi, rezultati |

Eksport baze nalazi se u folderu `database/`.

---

## Tehnologije

- Frontend:HTML, JavaScript,CSS i React
- Backend: PHP
- Baza: MariaDB i Python API
- Mape:
- Hosting:

---

## Pokretanje

---

## Struktura projekta

```
/
├── database/     # eksport baze
├── src/          # izvorni kod
├── LICENSE       # licenca
├── Progress.md   # status razvoja
└── README.md
```

---

## Licenca

Projekat je pod MIT licencom. Detalji su u fajlu [LICENSE](LICENSE).
