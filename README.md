# Predračun građevinskih radova

Web aplikacija za izradu predračuna građevinskih radova na osnovu normativa (utrošak materijala,
rada i mašina). Jezik interfejsa je bosanski, valuta KM, PDV 17%.

Aplikacija ima dvije odvojene cjeline:

1. **Firma** (`/aplikacija`, iza prijave) - zaposlenici građevinske firme rade predračune, prate
   situacije (privremene/okončanu), izdaju račune na osnovu situacija, vode dnevnik radova po
   projektu, uređuju cijene resursa i imaju pregled svih svojih projekata sa fazom realizacije.
   Postoji samo jedna vrsta zaposlenika - nema sistema uloga/dozvola.
2. **Javno** (`/izracunaj`, bez prijave) - bilo ko (npr. neko ko sam gradi kuću) može napraviti
   svoj predračun da uporedi sa ponudom izvođača, uz čitanje prosječnih cijena resursa (read-only,
   bez izmjene) i uvid u "Korisne informacije" (`/informacije`) - članke o građevinskim radovima.
   Javni predračun se ne čuva trajno niti dijeli linkom - izvoz u PDF/Excel na kraju je dovoljan.

Landing stranica na `/` vodi na jedno ili drugo.

> **Napomena:** Baza trenutno sadrži **DEMO normative** (probne, približne vrijednosti utroška i
> cijena) radi demonstracije aplikacije. Prije stvarne upotrebe ih je potrebno provjeriti ili
> zamijeniti pravim podacima - vidi [Spajanje postojeće baze normativa](#spajanje-postojeće-baze-normativa).

## Tehnologije

- **Frontend:** React + Vite + TypeScript, Tailwind CSS, shadcn/ui komponente, TanStack Query,
  react-router-dom, lucide-react
- **Backend:** Node.js + NestJS + TypeScript, Prisma ORM, PostgreSQL
- **Autentikacija:** JWT u httpOnly kolačiću (`@nestjs/jwt`, `bcryptjs`, `cookie-parser`) -
  samo za zaposlenike, javni dio aplikacije ne zahtijeva prijavu
- **Izvoz:** Puppeteer (PDF), ExcelJS (Excel)
- **Testovi:** Jest (unit testovi za servis obračuna)
- **Docker Compose:** servisi `db` (Postgres), `api` (NestJS) i `web` (React, statički build)

## Pokretanje

Potreban je samo Docker i Docker Compose.

```bash
cp .env.example .env
docker compose up --build
```

Prilikom prvog pokretanja `api` servis automatski izvršava Prisma migracije i puni bazu
demo normativima i jednim primjerom predračuna (`npx prisma migrate deploy && npx prisma db seed`).

Nakon pokretanja:

- Web aplikacija: http://localhost:5173 (landing stranica; `/izracunaj` za javni alat bez
  prijave, `/prijava` za zaposlenike, `/informacije` za korisne informacije)
- API: http://localhost:3001
- Postgres: `localhost:5432` (korisničko ime/lozinka iz `.env`)

Seed kreira demo zaposlenika `zaposlenik@firma.ba` sa lozinkom iz `DEMO_ZAPOSLENIK_LOZINKA`
(podrazumijevano `demo12345` - **obavezno promijeniti u produkciji**, kao i `JWT_SECRET`).

Portovi se mogu promijeniti kroz `.env` (`WEB_PORT`, `API_PORT`, `POSTGRES_PORT`) - korisno ako je
neki od podrazumijevanih portova već zauzet na vašem računaru.

### Pokretanje bez Dockera (lokalni razvoj)

```bash
# Backend
cd api
cp .env.example .env     # podesiti DATABASE_URL da pokazuje na vašu lokalnu Postgres bazu
npm install
npx prisma migrate dev
npx prisma db seed
npm run start:dev

# Frontend (u novom terminalu)
cd web
cp .env.example .env.local
npm install
npm run dev
```

### Testovi

```bash
cd api
npm test
```

Testovi pokrivaju `ObracunService` - jedinu tačku u aplikaciji gdje se računaju cijene
(raščlana materijal/rad/mašine, jedinična cijena, ukupno po stavci, međuzbiri grupa, PDV,
generisanje broja predračuna), uključujući zaokruživanje na ivičnim vrijednostima - i
`CijeneImportService` (parsiranje i validacija uvezenog cjenovnika: bosanski/standardni zapis
cijena, nepoznate šifre, neispravni redovi).

## Struktura projekta

```
predracun/
├── docker-compose.yml
├── .env.example                  # varijable za docker-compose.yml
├── api/                          # NestJS backend
│   ├── Dockerfile
│   ├── prisma/
│   │   ├── schema.prisma         # Resurs, Normativ, StavkaNormativa, Predracun, StavkaPredracuna,
│   │   │                         # Situacija, StavkaSituacije, Zaposlenik, Clanak, Racun, DnevnikUnos
│   │   └── seed.ts               # demo normativi, primjer predračuna, demo zaposlenik, članci
│   └── src/
│       ├── prisma/               # PrismaService/PrismaModule
│       ├── auth/                 # prijava/odjava zaposlenika (JWT u httpOnly kolačiću), guard
│       ├── zaposlenici/           # lista i dodavanje zaposlenika (iza guard-a)
│       ├── normativi/            # NormativiSource sloj (vidi ispod)
│       ├── obracun/               # ObracunService - sva računica cijena (sa Jest testovima)
│       ├── predracuni/           # CRUD predračuna i stavki (firma), autosave, generisanje broja,
│       │                         # izdaj/vrati-u-izradu, kaskadno preračunavanje cijena
│       ├── javni/                # isti predračuni/stavke/izvoz, ali bez prijave (javni: true)
│       ├── situacije/            # privremene/okončana situacija po predračunu, PDF izvoz
│       ├── racuni/               # fiskalni računi izdati na osnovu situacije, status plaćanja
│       ├── dnevnik/              # dnevnik radova po projektu (append-only)
│       ├── cijene/                # uvoz/izvoz cjenovnika (Excel/CSV), izmjena cijene resursa
│       ├── clanci/               # "Korisne informacije" - javno čitanje, uređivanje iza guard-a
│       ├── export/               # PDF (Puppeteer) i Excel (ExcelJS) izvoz
│       └── common/               # formatiranje, obrada grešaka
└── web/                          # React frontend
    └── src/
        ├── main.tsx              # router (landing, prijava, javni alat, informacije, /aplikacija)
        ├── App.tsx               # firma aplikacija (predracun/lista/situacije/racuni/dnevnik/zaposlenici)
        ├── pages/                 # LandingPage, LoginPage, JavniAlat, InformacijeLista, ClanakDetalj
        ├── api/                  # tipovi i fetch klijent ka backendu (firma + javni + auth)
        ├── components/           # Sidebar, ProjekatTabs, PredracunHeader, RacuniView, DnevnikView, ...
        ├── hooks/                 # TanStack Query hooks (usePredracun, useAuth, useRacuni, ...)
        └── lib/                  # formatiranje brojeva/datuma u bosanski format
```

## Pravila računanja

Sva računica se nalazi u `api/src/obracun/obracun.service.ts` i koristi `decimal.js` (nikad
`float`), sa zaokruživanjem na 2 decimale ("round half up"):

1. **Jedinična cijena pozicije iz normativa** = `Σ(utrošak resursa × cijena resursa)` posebno za
   materijal, rad i mašine, zatim zbir svega pomnožen **koeficijentom režije i dobiti** (polje u
   zaglavlju predračuna, npr. `1,075`).
2. **Ukupno stavke** = količina × jedinična cijena.
3. **Međuzbir grupe radova** = zbir "ukupno" svih stavki te grupe.
4. **Ukupno bez PDV-a** = zbir svih međuzbira; **PDV** = 17% toga; **UKUPNO SA PDV-om** = zbir.

Jedinična cijena i raščlana (materijal/rad/mašine) pozicije iz normativa se izračunaju i snime u
trenutku dodavanja pozicije u predračun (koristeći koeficijent koji u tom trenutku važi za
predračun) - naknadna izmjena koeficijenta u zaglavlju utiče samo na **nove** pozicije, već dodate
pozicije zadržavaju cijenu po kojoj su dodate (kao u stvarnom predračunu, gdje se već ugovorene
cijene stavki ne mijenjaju retroaktivno). Ručne stavke nemaju raščlanu - jedinična cijena se unosi
direktno.

## Ažuriranje cijena resursa i status predračuna

Cijene materijala, rada i mašina se mogu ažurirati kroz panel **"Cijene"** (dugme u sidebar-u
"Normativi") - ručno po stavci (inline, kao u Excelu) ili masovnim uvozom Excel/CSV cjenovnika
(`GET /resursi/izvoz` za preuzimanje trenutnog cjenovnika, `POST /resursi/uvoz` za vraćanje
izmijenjenog). Pošto u BiH ne postoji javan API sa prosječnim tržišnim cijenama građevinskog
materijala (BHAS objavljuje samo indekse u PDF biltenima, bez API-ja), cijene se održavaju ovako -
ručno, periodično, iz sopstvenog istraživanja tržišta ili ponuda dobavljača.

**Izmjena cijene resursa se odmah kaskadno odražava na sve pozicije koje tu cijenu koriste** - kao
u stvarnom životu (poskupljenje goriva utiče na cijenu rada bagera svuda, ne samo na buduće
pozicije). Ovo radi `PredracuniService.preracunajStavkeZaResurse()`. Jedini izuzetak su predračuni
sa statusom **IZDAT**:

- **NACRT** - predračun "u izradi", editabilan, prati kaskadne izmjene cijena resursa.
- **IZDAT** - predračun je predat klijentu (dugme "Izdaj predračun" uz potvrdu). Zaključan je za
  sve izmjene (zaglavlje, stavke) i izuzet iz kaskadnog preračunavanja - cijene ostaju tačno onakve
  kakve su bile u trenutku izdavanja, kao pravi poslovni dokument. Dugme "Vrati u izradu" ga vraća
  u NACRT ako zatreba revizija.

## Projekti - navigacija, faza realizacije, računi i dnevnik radova

Firma dio aplikacije ima stalni bočni meni (`web/src/components/Sidebar.tsx`): "Novi predračun",
"Projekti" (lista) i "Zaposlenici". Kad je neki projekat otvoren, iznad sadržaja se pojavljuju
tabovi (`ProjekatTabs.tsx`): **Predračun / Situacije / Računi / Dnevnik radova**.

- **Faza realizacije** - lista projekata prikazuje izvedenu fazu (U izradi / Izdato / U realizaciji
  / Završeno), izračunatu iz statusa predračuna i postojanja situacija - nije posebna kolona u bazi
  (vidi `PredracuniService.izracunajFazuRealizacije`).
- **Računi** (`api/src/racuni/`) - fiskalni dokument (broj "RN-YYYY-NNN", rok plaćanja, status
  neplaćen/djelimično/plaćen) izdat na osnovu situacije - namjerno odvojen od situacije (tehnički
  obračun) kao u stvarnoj praksi građevinskih firmi u BiH. Jedna situacija ima najviše jedan račun.
- **Dnevnik radova** (`api/src/dnevnik/`) - praktična, pojednostavljena evidencija po projektu
  (datum, vremenski uslovi, broj radnika, mehanizacija, opis izvedenih radova, isporučen materijal,
  napomena, autor). **Ne zamjenjuje pravno obavezujući, papirni građevinski dnevnik** propisan
  pravilnikom (koji vodi izvođač uz ovjeru nadzornog organa, sa numerisanim stranicama i bez
  mogućnosti brisanja) - ovo je radna evidencija unutar aplikacije. Append-only: moguće je obrisati
  samo posljednji (hronološki najnoviji) unos, isto kao kod situacija.

## Sloj za normative (`NormativiSource`)

Cijela aplikacija pristupa normativima isključivo preko interfejsa definisanog u
`api/src/normativi/normativi-source.interface.ts`:

```ts
interface NormativiSource {
  searchNormativi(query: string): Promise<NormativSearchRezultatDto[]>;
  getNormativSaStavkama(sifra: string): Promise<NormativDetaljiDto | null>;
  getResurs(id: string): Promise<ResursDto | null>;
  listResursi(): Promise<ResursDto[]>;
}
```

Trenutna implementacija, `LocalNormativiSource` (`api/src/normativi/local-normativi.source.ts`),
čita demo podatke iz naše Postgres baze preko Prisme. Registruje se kao provider u
`api/src/normativi/normativi.module.ts`:

```ts
providers: [
  { provide: NORMATIVI_SOURCE, useClass: LocalNormativiSource },
  NormativiService,
],
```

Nijedan drugi dio backend-a (servisi za predračune, kontroleri, export) ne zna ništa o Prismi ili
Postgresu kada je riječ o normativima - svi zavise samo od `NormativiSource` interfejsa preko
`NormativiService`.

### Spajanje postojeće baze normativa

Kada budete imali pristup svojoj postojećoj bazi (SQL Server ili MySQL), postoje dva pristupa -
izaberite onaj koji više odgovara vašoj situaciji:

**Opcija A - Direktna veza (`ExternalNormativiSource`)**

1. Dodajte novi Prisma datasource/klijent za vašu bazu (SQL Server i MySQL su podržani
   provideri u Prisma). Najlakši način da dobijete polazna polja/tabele je
   `npx prisma db pull` nad postojećom bazom - to generiše `schema.prisma` iz stvarne strukture
   koju možete prilagoditi.
2. Napravite `api/src/normativi/external-normativi.source.ts` koji implementira isti
   `NormativiSource` interfejs, mapirajući vaše tabele/kolone na `NormativSearchRezultatDto`,
   `NormativDetaljiDto`, `ResursDto`.
3. U `normativi.module.ts` zamijenite provider:
   ```ts
   { provide: NORMATIVI_SOURCE, useClass: ExternalNormativiSource }
   ```
4. Ostatak aplikacije (predračuni, export, frontend) se ne mijenja - svi koriste isti interfejs.

**Opcija B - Uvozna skripta**

Ako ne želite da aplikacija direktno u produkciji čita vašu postojeću bazu (npr. zbog mrežne
izolacije ili performansi), napišite jednokratnu/periodičnu skriptu (slično `prisma/seed.ts`) koja
čita iz vaše baze i upisuje (`upsert`) u lokalne `Resurs` / `Normativ` / `StavkaNormativa` tabele.
U tom slučaju `LocalNormativiSource` ostaje nepromijenjen - mijenja se samo izvor podataka u njoj.

## Format brojeva i datuma

- Novac: `1.234,56 KM` (tačka kao razdjelnik hiljada, zarez za decimale, KM sufiks)
- Datumi: `dd.mm.yyyy`
- Implementirano u `web/src/lib/format.ts` (frontend) i `api/src/common/format.util.ts`
  (backend, za PDF/Excel dokumente)

## API pregled

Rute bez napomene su javne (ne zahtijevaju prijavu). Rute označene 🔒 zahtijevaju JWT kolačić
zaposlenika (`JwtAuthGuard`) i vraćaju 401 bez njega.

| Metoda | Ruta | Opis |
|---|---|---|
| GET | `/normativi/search?q=` | Pretraga normativa po šifri ili nazivu |
| GET | `/normativi/:sifra` | Normativ sa stavkama (resursi + utrošak) |
| GET | `/resursi` | Lista svih resursa (prosječne cijene - čitanje je javno) |
| GET | `/resursi/izvoz` | Preuzimanje cjenovnika u Excelu |
| 🔒 PATCH | `/resursi/:id/cijena` | Izmjena cijene resursa (kaskadno preračunava NACRT predračune) |
| 🔒 POST | `/resursi/uvoz` | Masovni uvoz cjenovnika (.xlsx/.csv) |
| POST | `/auth/prijava` | Prijava zaposlenika (email/lozinka), postavlja httpOnly JWT kolačić |
| POST | `/auth/odjava` | Odjava, briše kolačić |
| 🔒 GET | `/auth/ja` | Trenutno prijavljeni zaposlenik (provjera sesije na frontendu) |
| 🔒 GET | `/zaposlenici` | Lista zaposlenika |
| 🔒 POST | `/zaposlenici` | Dodavanje novog zaposlenika (email, ime, lozinka) |
| GET | `/clanci` | Objavljeni članci "Korisne informacije" |
| GET | `/clanci/:id` | Jedan objavljeni članak |
| 🔒 GET | `/clanci/svi` | Svi članci, uključujući neobjavljene |
| 🔒 POST/PATCH/DELETE | `/clanci...` | Uređivanje članaka |
| 🔒 POST | `/predracuni` | Novi firma predračun (broj: `PR-YYYY-NNN`) |
| 🔒 GET | `/predracuni` | Lista svih firma predračuna |
| 🔒 GET | `/predracuni/najnoviji` | Posljednji ažurirani predračun (za učitavanje stranice) |
| 🔒 GET | `/predracuni/:id` | Predračun sa stavkama, grupama i ukupnim iznosima |
| 🔒 PATCH | `/predracuni/:id` | Izmjena zaglavlja (naziv, investitor, datum, koeficijent, avans/garancija) |
| 🔒 PATCH | `/predracuni/:id/izdaj` | Finalizuje predračun (status → IZDAT, zaključava izmjene) |
| 🔒 PATCH | `/predracuni/:id/vrati-u-izradu` | Vraća izdat predračun u status NACRT |
| 🔒 POST/PATCH/DELETE | `/predracuni/:id/stavke...` | Dodavanje/izmjena/brisanje/reorder stavki |
| 🔒 GET | `/predracuni/:id/export/pdf` \| `/export/excel` | Izvoz u PDF / Excel |
| 🔒 POST | `/predracuni/:predracunId/situacije` | Nova situacija (privremena/okončana) |
| 🔒 GET | `/predracuni/:predracunId/situacije` | Lista situacija predračuna |
| 🔒 GET/DELETE | `/situacije/:id` | Detalji / brisanje situacije |
| 🔒 GET | `/situacije/:id/export/pdf` | Izvoz situacije u PDF |
| 🔒 POST | `/situacije/:situacijaId/racuni` | Izdavanje računa na osnovu situacije (broj: `RN-YYYY-NNN`) |
| 🔒 GET | `/predracuni/:predracunId/racuni` | Lista računa za projekat |
| 🔒 GET | `/racuni/:id` | Detalji računa |
| 🔒 PATCH | `/racuni/:id` | Izmjena statusa plaćanja / roka / napomene |
| 🔒 GET | `/racuni/:id/export/pdf` | Izvoz računa u PDF |
| 🔒 POST | `/predracuni/:predracunId/dnevnik` | Novi unos u dnevnik radova (autor iz sesije) |
| 🔒 GET | `/predracuni/:predracunId/dnevnik` | Lista unosa dnevnika za projekat |
| 🔒 DELETE | `/dnevnik/:id` | Brisanje unosa (samo posljednji) |
| POST | `/javni/predracuni` | Novi javni predračun, bez prijave (broj: `IZR-YYYY-NNN`) |
| GET/PATCH | `/javni/predracuni/:id` | Čitanje / izmjena zaglavlja (bez avansa/garancije) |
| POST/PATCH/DELETE | `/javni/predracuni/:id/stavke...` | Dodavanje/izmjena/brisanje/reorder stavki |
| GET | `/javni/predracuni/:id/export/pdf` \| `/export/excel` | Izvoz u PDF / Excel |

Javni kontroler nema rute za situacije, izdavanje ni uređivanje cijena - te mogućnosti postoje
isključivo u firminom dijelu. Svaka javna ruta provjerava da predračun ima `javni: true` prije
nego što delegira istom `PredracuniService` koji koristi i firma (vidi `ensureJavni`).

## Poznata ograničenja demo verzije

- Postoji samo jedna vrsta zaposlenika - nema sistema uloga/dozvola unutar firme.
- Zaposleničke naloge kreira samo neko ko je već prijavljen (nema javne registracije) - preko
  "Zaposlenici" forme u aplikaciji ili direktno u bazi.
- Javni predračuni se ne čuvaju trajno niti dijele linkom - izvoz PDF/Excel na kraju je jedini
  način da korisnik ponese rezultat (`sessionStorage` samo čuva id kroz slučajan refresh iste kartice).
- "Korisne informacije" trenutno sadrže samo demo/placeholder članke - pravi sadržaj iz stručne
  literature stiže naknadno i unosiće se kroz postojeće 🔒 `/clanci` rute za uređivanje.
- Dnevnik radova je pojednostavljena, praktična evidencija - nema potpisa/ovjere niti pravno
  zamjenjuje papirni građevinski dnevnik propisan pravilnikom, i ne povezuje dnevne unose
  automatski sa izvedenim količinama u situaciji (situacija se i dalje popunjava ručno).
