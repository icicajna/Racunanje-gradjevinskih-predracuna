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
  demo: boolean;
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
  /** Pretraga normativa po šifri ili nazivu (za combobox). */
  searchNormativi(query: string): Promise<NormativSearchRezultatDto[]>;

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
}

export const NORMATIVI_SOURCE = "NORMATIVI_SOURCE";
