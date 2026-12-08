import { Injectable } from "@nestjs/common";
import Decimal from "decimal.js";

export const PDV_STOPA = new Decimal("0.17");

export type DecimalInput = string | number | Decimal;

export interface UtrosakResursaInput {
  tip: "MATERIJAL" | "RAD" | "MASINA";
  utrosak: DecimalInput;
  cijena: DecimalInput;
}

export interface AnalizaCijeneRezultat {
  materijal: string;
  rad: string;
  masine: string;
  direktniTrosak: string;
  koeficijent: string;
  jedinicnaCijena: string;
}

export interface StavkaZaMeduzbir {
  ukupno: DecimalInput;
}

export interface TotalsRezultat {
  ukupnoBezPdv: string;
  pdv: string;
  ukupnoSaPdv: string;
}

/**
 * Čista kalkulacija cijena predračuna - bez pristupa bazi. Novac se uvijek
 * računa preko Decimal (nikad float), zaokruživanje na 2 decimale metodom
 * "round half up".
 */
@Injectable()
export class ObracunService {
  round2(value: DecimalInput): Decimal {
    return new Decimal(value).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  }

  /**
   * Analiza cijene pozicije iz normativa: zbir (utrošak × cijena) po tipu
   * resursa (materijal/rad/mašine), direktni trošak i jedinična cijena
   * nakon primjene koeficijenta režije i dobiti.
   */
  izracunajAnalizuCijene(
    stavkeResursa: UtrosakResursaInput[],
    koeficijent: DecimalInput,
  ): AnalizaCijeneRezultat {
    const koef = new Decimal(koeficijent);
    const zbirPoTipu = { MATERIJAL: new Decimal(0), RAD: new Decimal(0), MASINA: new Decimal(0) };

    for (const s of stavkeResursa) {
      const trosak = new Decimal(s.utrosak).times(new Decimal(s.cijena));
      zbirPoTipu[s.tip] = zbirPoTipu[s.tip].plus(trosak);
    }

    const direktniTrosak = zbirPoTipu.MATERIJAL.plus(zbirPoTipu.RAD).plus(zbirPoTipu.MASINA);
    const jedinicnaCijena = this.round2(direktniTrosak.times(koef));

    return {
      materijal: this.round2(zbirPoTipu.MATERIJAL).toFixed(2),
      rad: this.round2(zbirPoTipu.RAD).toFixed(2),
      masine: this.round2(zbirPoTipu.MASINA).toFixed(2),
      direktniTrosak: this.round2(direktniTrosak).toFixed(2),
      koeficijent: koef.toFixed(4),
      jedinicnaCijena: jedinicnaCijena.toFixed(2),
    };
  }

  /** Jedinična cijena normativne pozicije (bez raščlane), zaokružena na 2 decimale. */
  izracunajJedinicnuCijenu(stavkeResursa: UtrosakResursaInput[], koeficijent: DecimalInput): string {
    return this.izracunajAnalizuCijene(stavkeResursa, koeficijent).jedinicnaCijena;
  }

  /** Ukupno stavke = količina × jedinična cijena, zaokruženo na 2 decimale. */
  izracunajUkupnoStavke(kolicina: DecimalInput, jedinicnaCijena: DecimalInput): string {
    return this.round2(new Decimal(kolicina).times(new Decimal(jedinicnaCijena))).toFixed(2);
  }

  /** Međuzbir grupe radova = zbir "ukupno" svih stavki te grupe. */
  izracunajMeduzbirGrupe(stavke: StavkaZaMeduzbir[]): string {
    const zbir = stavke.reduce((acc, s) => acc.plus(new Decimal(s.ukupno)), new Decimal(0));
    return this.round2(zbir).toFixed(2);
  }

  /** Ukupno bez PDV-a, PDV (17%) i ukupno sa PDV-om, na osnovu svih stavki predračuna. */
  izracunajTotals(stavke: StavkaZaMeduzbir[]): TotalsRezultat {
    const ukupnoBezPdv = stavke.reduce((acc, s) => acc.plus(new Decimal(s.ukupno)), new Decimal(0));
    const ukupnoBezPdvZaokruzeno = this.round2(ukupnoBezPdv);
    const pdv = this.round2(ukupnoBezPdvZaokruzeno.times(PDV_STOPA));
    const ukupnoSaPdv = this.round2(ukupnoBezPdvZaokruzeno.plus(pdv));

    return {
      ukupnoBezPdv: ukupnoBezPdvZaokruzeno.toFixed(2),
      pdv: pdv.toFixed(2),
      ukupnoSaPdv: ukupnoSaPdv.toFixed(2),
    };
  }

  /** Generiše sljedeći broj predračuna u formatu PREFIKS-YYYY-NNN za zadatu godinu. */
  generisiBrojPredracuna(godina: number, redniBrojUGodini: number, prefiks = "PR"): string {
    const rb = String(redniBrojUGodini).padStart(3, "0");
    return `${prefiks}-${godina}-${rb}`;
  }

  /**
   * Kumulativno "otplaćen" (odbijen) avans do zadatog omjera izvršenja ugovora.
   * `omjerIzvrsenja` je razlomak (0 = ništa izvedeno, 1 = cijeli ugovor, >1 za
   * eventualni višak radova) - avans se proporcionalno odbija napretku radova.
   */
  izracunajAvansKumulativno(avansUkupno: DecimalInput, omjerIzvrsenja: DecimalInput): string {
    return this.round2(new Decimal(avansUkupno).times(omjerIzvrsenja)).toFixed(2);
  }

  /** Zadržana garancija = osnovica (bez PDV-a) × procenat garancije / 100. */
  izracunajGaranciju(osnovicaBezPdv: DecimalInput, garancijaProcenat: DecimalInput): string {
    return this.round2(new Decimal(osnovicaBezPdv).times(garancijaProcenat).dividedBy(100)).toFixed(2);
  }

  /** a - b, zaokruženo na 2 decimale - npr. za deltu avansa između dvije situacije. */
  oduzmiIznose(a: DecimalInput, b: DecimalInput): string {
    return this.round2(new Decimal(a).minus(b)).toFixed(2);
  }
}
