// TypeScript tipovi podataka koje frontend prima od backenda. Oni "preslikavaju"
// oblik odgovora API-ja (DTO-e sa servera) pa urednik zna koja polja postoje i
// kojeg su tipa. Novčane vrijednosti su stringovi (ne brojevi) jer backend čuva
// tačne decimalne iznose kao string - formatiranje radi lib/format.ts.

export type TipResursa = "MATERIJAL" | "RAD" | "MASINA";

export interface NormativSearchRezultat {
  id: string;
  sifra: string;
  naziv: string;
  jedinica: string;
  grupaRadova: string;
  // Niži nivoi hijerarhije - za prikaz pune putanje (Vrsta › Poglavlje › Grupa).
  poglavlje: string | null;
  grupe: string | null;
  demo: boolean;
}

/** Opseg (grana hijerarhije) za pretragu normativa. Prazno = cijeli šifarnik. */
export interface NormativiOpseg {
  vrsta?: string;
  poglavlje?: string;
  grupe?: string;
}

/** Čvor u hijerarhijskom pregledu normativa (drill-down). */
export interface StabloCvor {
  kljuc: string;
  broj: number;
}

export interface ResursDto {
  id: string;
  tip: TipResursa;
  sifra: string;
  naziv: string;
  jedinica: string;
  cijena: string;
  cijenaAzurirana: string;
  izvorCijene: string | null;
  demo: boolean;
}

export interface StavkaNormativaDto {
  resurs: ResursDto;
  utrosak: string;
}

export interface NormativDetalji extends NormativSearchRezultat {
  opis: string | null;
  stavke: StavkaNormativaDto[];
}

export interface AnalizaCijene {
  materijal: string;
  rad: string;
  masine: string;
  direktniTrosak: string;
  koeficijent: string;
  jedinicnaCijena: string;
}

export interface StavkaPredracunaDto {
  id: string;
  rb: number;
  normativId: string | null;
  sifra: string;
  opis: string;
  /** Operacija (list hijerarhije) iz normativa; null za ručne stavke. */
  operacija: string | null;
  /** Poglavlje iz normativa (kontekst); null za ručne stavke. */
  poglavlje: string | null;
  /** Grupa iz normativa (kontekst); null za ručne stavke. */
  grupe: string | null;
  jedinica: string;
  grupaRadova: string;
  kolicina: string;
  jedinicnaCijena: string;
  ukupno: string;
  rucnaStavka: boolean;
  analiza: AnalizaCijene | null;
}

export interface GrupaRadovaDto {
  grupaRadova: string;
  stavke: StavkaPredracunaDto[];
  meduzbir: string;
}

export interface TotalsDto {
  ukupnoBezPdv: string;
  pdv: string;
  ukupnoSaPdv: string;
}

export type StatusPredracuna = "NACRT" | "IZDAT";

// Puni predračun: zaglavlje + stavke (ravna lista), iste stavke grupisane po
// grupi radova (grupe) i ukupni iznosi (totals). Frontend koristi "grupe" za
// prikaz po sekcijama, a "stavke" npr. za preuređivanje.
export interface PredracunDto {
  id: string;
  broj: string;
  nazivObjekta: string;
  investitor: string;
  investitorAdresa: string | null;
  investitorId: string | null;
  datum: string;
  koeficijent: string;
  status: StatusPredracuna;
  avansProcenat: string | null;
  garancijaProcenat: string | null;
  javni: boolean;
  updatedAt: string;
  stavke: StavkaPredracunaDto[];
  grupe: GrupaRadovaDto[];
  totals: TotalsDto;
}

// Izvedena faza projekta (računa je backend iz statusa + situacija), za prikaz
// u listi projekata: u izradi -> izdato -> u realizaciji -> završeno.
export type FazaRealizacije = "U_IZRADI" | "IZDATO" | "U_REALIZACIJI" | "ZAVRSENO";

export interface PredracunListItemDto {
  id: string;
  broj: string;
  nazivObjekta: string;
  investitor: string;
  datum: string;
  status: StatusPredracuna;
  fazaRealizacije: FazaRealizacije;
  updatedAt: string;
  totals: TotalsDto;
}

export interface ApiGreska {
  statusCode: number;
  poruka: string;
}

export interface AzuriranjeCijeneRezultat {
  resurs: ResursDto;
  azuriranoStavki: number;
  azuriranoPredracuna: number;
}

export interface UvozCijenaRezultat {
  azurirano: number;
  nepoznateSifre: string[];
  greske: { red: number; poruka: string }[];
  azuriranoStavki: number;
  azuriranoPredracuna: number;
}

export type TipSituacije = "PRIVREMENA" | "OKONCANA";

export interface StavkaSituacijeDto {
  id: string;
  stavkaPredracunaId: string;
  sifra: string;
  opis: string;
  jedinica: string;
  grupaRadova: string;
  ugovorenaKolicina: string;
  izvedenoOvajPut: string;
  kumulativnoIzvedeno: string;
  jedinicnaCijena: string;
  iznosOvajPut: string;
  iznosKumulativno: string;
}

export interface SituacijaDto {
  id: string;
  predracunId: string;
  broj: number;
  tip: TipSituacije;
  datum: string;
  periodOd: string | null;
  periodDo: string | null;
  napomena: string | null;
  ukupnoBezPdv: string;
  pdv: string;
  ukupnoSaPdv: string;
  avansOdbijenOvajPut: string;
  garancijaZadrzanaOvajPut: string;
  zaIsplatu: string;
  stavke: StavkaSituacijeDto[];
}

export interface CreateSituacijaStavkaInput {
  stavkaPredracunaId: string;
  izvedenoOvajPut: string;
}

export interface CreateSituacijaInput {
  tip: TipSituacije;
  periodOd?: string;
  periodDo?: string;
  napomena?: string;
  stavke: CreateSituacijaStavkaInput[];
}

export interface ZaposlenikDto {
  id: string;
  email: string;
  ime: string;
}

export interface ClanakDto {
  id: string;
  naslov: string;
  kategorija: string;
  sadrzaj: string;
  objavljen: boolean;
  createdAt: string;
  updatedAt: string;
}

export type StatusRacuna = "NEPLACEN" | "DJELIMICNO_PLACEN" | "PLACEN";

export interface RacunDto {
  id: string;
  situacijaId: string;
  predracunId: string;
  broj: string;
  datum: string;
  rokPlacanja: string | null;
  iznos: string;
  status: StatusRacuna;
  placenoIznos: string;
  napomena: string | null;
  brojSituacije: number;
  tipSituacije: TipSituacije;
}

export interface CreateRacunInput {
  rokPlacanja?: string;
  napomena?: string;
}

export interface UpdateRacunInput {
  status?: StatusRacuna;
  placenoIznos?: string;
  rokPlacanja?: string;
  napomena?: string;
}

export interface DnevnikUnosDto {
  id: string;
  predracunId: string;
  listBroj: number | null;
  datum: string;
  vremenskiUslovi: string | null;
  // Temperature backend čuva kao Decimal, pa stižu kao string (npr. "18.5") ili null.
  temperaturaZraka: string | null;
  vodostaj: string | null;
  temperaturaGradiva: string | null;
  brojRadnika: number | null;
  radnaSnaga: string | null;
  mehanizacija: string | null;
  opisRadova: string;
  materijalIsporucen: string | null;
  upisNadzora: string | null;
  napomena: string | null;
  potpisVoditelj: string | null;
  potpisNadzor: string | null;
  autor: string;
  createdAt: string;
}

export interface CreateDnevnikUnosInput {
  datum?: string;
  vremenskiUslovi?: string;
  temperaturaZraka?: number;
  vodostaj?: string;
  temperaturaGradiva?: number;
  brojRadnika?: number;
  radnaSnaga?: string;
  mehanizacija?: string;
  opisRadova: string;
  materijalIsporucen?: string;
  upisNadzora?: string;
  napomena?: string;
  potpisVoditelj?: string;
  potpisNadzor?: string;
}

/** Jedan nadzorni inženjer u listi stručnog nadzora (zaglavlje dnevnika). */
export interface NadzorniInzenjer {
  ime?: string;
  akt?: string;
}

/** Zaglavlje (naslovne stranice) građevinskog dnevnika - podaci o gradilištu. */
export interface DnevnikZaglavljeDto {
  id: string;
  predracunId: string;
  izvodjacNaziv: string | null;
  izvodjacAdresa: string | null;
  izvodjacOIB: string | null;
  investitorAdresa: string | null;
  gradjevinaOpis: string | null;
  dozvolaKlasa: string | null;
  dozvolaUrbroj: string | null;
  dozvolaDatum: string | null;
  odgovornaOsobaIme: string | null;
  odgovornaOsobaAkt: string | null;
  nadzorniInzenjeri: NadzorniInzenjer[] | null;
  glavniNadzorniIme: string | null;
  glavniNadzorniAkt: string | null;
  nadzorFirmaNaziv: string | null;
  nadzorFirmaOIB: string | null;
  prijavaPocetka: string | null;
  pocetakRadova: string | null;
  zavrsetakRadova: string | null;
}

export interface UpsertDnevnikZaglavljeInput {
  izvodjacNaziv?: string;
  izvodjacAdresa?: string;
  izvodjacOIB?: string;
  investitorAdresa?: string;
  gradjevinaOpis?: string;
  dozvolaKlasa?: string;
  dozvolaUrbroj?: string;
  dozvolaDatum?: string;
  odgovornaOsobaIme?: string;
  odgovornaOsobaAkt?: string;
  nadzorniInzenjeri?: NadzorniInzenjer[];
  glavniNadzorniIme?: string;
  glavniNadzorniAkt?: string;
  nadzorFirmaNaziv?: string;
  nadzorFirmaOIB?: string;
  prijavaPocetka?: string;
  pocetakRadova?: string;
  zavrsetakRadova?: string;
}

// Postavke firme (izdavača računa) - popunjavaju se jednom, idu u zaglavlje/podnožje
// računa. Sva polja su opciona (null dok ih korisnik ne unese).
export interface PostavkeFirmeDto {
  naziv: string | null;
  djelatnost: string | null;
  adresa: string | null;
  postanskiGrad: string | null;
  telefon: string | null;
  fax: string | null;
  mobitel: string | null;
  email: string | null;
  web: string | null;
  ziroRacun: string | null;
  idBroj: string | null;
  pdvBroj: string | null;
  sastavioZadano: string | null;
  podnozje: string | null;
}

export interface UpsertPostavkeFirmeInput {
  naziv?: string;
  djelatnost?: string;
  adresa?: string;
  postanskiGrad?: string;
  telefon?: string;
  fax?: string;
  mobitel?: string;
  email?: string;
  web?: string;
  ziroRacun?: string;
  idBroj?: string;
  pdvBroj?: string;
  sastavioZadano?: string;
  podnozje?: string;
}
