export type TipResursa = "MATERIJAL" | "RAD" | "MASINA";

export interface NormativSearchRezultat {
  id: string;
  sifra: string;
  naziv: string;
  jedinica: string;
  grupaRadova: string;
  demo: boolean;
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

export interface PredracunDto {
  id: string;
  broj: string;
  nazivObjekta: string;
  investitor: string;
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
  datum: string;
  vremenskiUslovi: string | null;
  brojRadnika: number | null;
  mehanizacija: string | null;
  opisRadova: string;
  materijalIsporucen: string | null;
  napomena: string | null;
  autor: string;
  createdAt: string;
}

export interface CreateDnevnikUnosInput {
  datum?: string;
  vremenskiUslovi?: string;
  brojRadnika?: number;
  mehanizacija?: string;
  opisRadova: string;
  materijalIsporucen?: string;
  napomena?: string;
}
