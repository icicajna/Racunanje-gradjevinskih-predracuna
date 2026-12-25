/**
 * Apstraktni pristup normativima. Ostatak aplikacije zavisi isključivo od
 * ovog interfejsa, nikad direktno od konkretne baze. Trenutna implementacija
 * (`LocalNormativiSource`) čita demo podatke iz naše Postgres baze preko
 * Prisme. Kada bude dostupna postojeća baza normativa (SQL Server/MySQL),
 * napraviti `ExternalNormativiSource` koji implementira isti interfejs i
 * zamijeniti provider u `normativi.module.ts` - vidi README.
 */

export type TipResursaDto = "MATERIJAL" | "RAD" | "MASINA";

export interface ResursDto {
  id: string;
  tip: TipResursaDto;
  sifra: string;
  naziv: string;
  jedinica: string;
  cijena: string; // decimalni broj kao string, radi tačnosti
  cijenaAzurirana: string; // ISO datum
  izvorCijene: string | null;
  demo: boolean;
}

export interface NormativSearchRezultatDto {
  id: string;
  sifra: string;
  naziv: string;
  jedinica: string;
  grupaRadova: string;
  /** Poglavlje i grupa (niži nivoi hijerarhije) - za prikaz pune putanje u rezultatu. */
  poglavlje: string | null;
  grupe: string | null;
  demo: boolean;
}

/**
 * Opseg (grana hijerarhije) za pretragu. Kad je zadan, pretraga se ograničava na
 * tu vrstu rada / poglavlje / grupu. Prazno = pretraga po cijelom šifarniku.
 */
export interface NormativiOpseg {
  vrsta?: string;
  poglavlje?: string;
  grupe?: string;
}

/** Jedan čvor u hijerarhijskom pregledu (drill-down) normativa. */
export interface StabloCvorDto {
  /** Vrijednost nivoa (naziv vrste rada / poglavlja / grupe). */
  kljuc: string;
  /** Broj pozicija (normativa) ispod ovog čvora. */
  broj: number;
}

export interface StavkaNormativaDto {
  resurs: ResursDto;
  utrosak: string;
}

export interface NormativDetaljiDto extends NormativSearchRezultatDto {
  opis: string | null;
  poglavlje: string | null;
  grupe: string | null;
  stavke: StavkaNormativaDto[];
}

export interface NormativiSource {
  /**
   * Pretraga normativa po šifri ili nazivu (za combobox). Opcioni `opseg`
   * ograničava pretragu na granu hijerarhije (vrsta/poglavlje/grupa).
   */
  searchNormativi(query: string, opseg?: NormativiOpseg): Promise<NormativSearchRezultatDto[]>;

  /** Nivo 1 drill-downa: sve vrste radova sa brojem pozicija. */
  listVrsteRada(): Promise<StabloCvorDto[]>;

  /** Nivo 2: poglavlja unutar date vrste rada. */
  listPoglavlja(vrstaRada: string): Promise<StabloCvorDto[]>;

  /** Nivo 3: grupe unutar datog poglavlja. */
  listGrupe(vrstaRada: string, poglavlje: string): Promise<StabloCvorDto[]>;

  /** Nivo 4 (listovi): pozicije (normativi) unutar date grupe. */
  listOperacije(
    vrstaRada: string,
    poglavlje: string,
    grupe: string,
  ): Promise<NormativSearchRezultatDto[]>;

  /** Dohvat normativa zajedno sa stavkama (resursi + utrošak). */
  getNormativSaStavkama(sifra: string): Promise<NormativDetaljiDto | null>;

  /** Dohvat jednog resursa po id-u. */
  getResurs(id: string): Promise<ResursDto | null>;

  /** Lista svih resursa (za potrebe interfejsa/administracije). */
  listResursi(): Promise<ResursDto[]>;

  /**
   * Izmjena cijene resursa (ažuriranje na tržišnu/internu vrijednost).
   * Implementacija postavlja i `cijenaAzurirana` na trenutni datum.
   */
  updateResursCijena(id: string, cijena: string, izvorCijene?: string): Promise<ResursDto>;

  /**
   * Masovna izmjena cijena više resursa odjednom (koristi uvoz cjenovnika).
   * Implementacija je dužna izvršiti sve izmjene ATOMSKI (transakcija) - ili sve
   * prođu ili nijedna - i postaviti `cijenaAzurirana` na trenutni datum.
   * Transakcija je namjerno iza porta: ostatak aplikacije ne zna za bazu.
   */
  updateResursCijene(
    stavke: { id: string; cijena: string; izvorCijene?: string }[],
  ): Promise<void>;
}

export const NORMATIVI_SOURCE = "NORMATIVI_SOURCE";
