import { StatusPredracuna } from "@prisma/client";

// Oblik predračuna koji servis vraća (DTO za API i izvoz). Svi novčani iznosi su
// STRINGOVI jer su već izračunati preko ObracunService-a (Decimal, tačno) - niko
// ih dalje ne smije ponovo računati floatom. Ovaj tip je jedini "ugovor" o obliku
// odgovora; i API i PDF/Excel izvoz ga koriste, pa su iznosi svuda identični.

export interface AnalizaCijeneDto {
  materijal: string;
  rad: string;
  masine: string;
  direktniTrosak: string;
  koeficijent: string;
  jedinicnaCijena: string;
}

export interface StavkaPredracunaResponse {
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
  analiza: AnalizaCijeneDto | null;
}

export interface GrupaRadovaResponse {
  grupaRadova: string;
  stavke: StavkaPredracunaResponse[];
  /** Zbir "ukupno" svih stavki grupe - već izračunat (ObracunService). */
  meduzbir: string;
}

export interface TotalsResponse {
  ukupnoBezPdv: string;
  pdv: string;
  ukupnoSaPdv: string;
}

export interface PredracunResponse {
  id: string;
  broj: string;
  nazivObjekta: string;
  investitor: string;
  investitorAdresa: string | null;
  investitorId: string | null;
  datum: Date;
  koeficijent: string;
  status: StatusPredracuna;
  javni: boolean;
  avansProcenat: string | null;
  garancijaProcenat: string | null;
  updatedAt: Date;
  stavke: StavkaPredracunaResponse[];
  grupe: GrupaRadovaResponse[];
  totals: TotalsResponse;
}
