import { Injectable } from "@nestjs/common";
import Decimal from "decimal.js";

// Stopa PDV-a u BiH (17%). Decimal (a ne obični broj) jer se novac nikad ne
// smije računati floatom - 0.1 + 0.2 u JS-u nije tačno 0.3.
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

// --- Obračun situacije (izvedeni radovi) ---------------------------------
// Ulazi su "ravni" (bez baze) da bi cijeli obračun situacije bio čisto i
// jednostavno unit-testabilan. SituacijeService samo pripremi ove podatke iz
// baze i pozove izracunajSituaciju.

export interface SituacijaStavkaObracunInput {
  stavkaPredracunaId: string;
  /** Koliko je izvedeno u OVOJ situaciji. */
  izvedenoOvajPut: DecimalInput;
  /** Jedinična cijena iz predračuna (snapshot). */
  jedinicnaCijena: DecimalInput;
  /** Dosad kumulativno izvedeno za ovu stavku (iz ranijih situacija), 0 ako nema. */
  prethodnoKumulativno: DecimalInput;
}

export interface SituacijaObracunInput {
  stavke: SituacijaStavkaObracunInput[];
  /** Zbir kumulativnih iznosa stavki koje NISU u ovoj situaciji (iz ranijih situacija). */
  kumulativnoNeukljucenih: DecimalInput;
  predracunUkupnoBezPdv: DecimalInput;
  predracunUkupnoSaPdv: DecimalInput;
  /** Procenat avansa (npr. "30") ili null/undefined ako ugovor nema avans. */
  avansProcenat?: DecimalInput | null;
  /** Procenat garancije (npr. "5") ili null/undefined ako nema garancije. */
  garancijaProcenat?: DecimalInput | null;
  /** Zbir avansa već odbijenog u ranijim situacijama. */
  avansVecOdbijen: DecimalInput;
}

export interface SituacijaStavkaObracun {
  stavkaPredracunaId: string;
  izvedenoOvajPut: string;
  kumulativnoIzvedeno: string;
  jedinicnaCijena: string;
  iznosOvajPut: string;
  iznosKumulativno: string;
}

export interface SituacijaObracunRezultat {
  stavke: SituacijaStavkaObracun[];
  ukupnoBezPdv: string;
  pdv: string;
  ukupnoSaPdv: string;
  avansOdbijenOvajPut: string;
  garancijaZadrzanaOvajPut: string;
  zaIsplatu: string;
}

/**
 * Čista kalkulacija cijena predračuna - bez pristupa bazi. Novac se uvijek
 * računa preko Decimal (nikad float), zaokruživanje na 2 decimale metodom
 * "round half up".
 */
@Injectable()
export class ObracunService {
  // Zaokruži na 2 decimale po pravilu "pola gore" (0.005 -> 0.01). Koristi se
  // na svakom koraku da iznosi uvijek budu "novčano" uredni.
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
    // koeficijent = množilac na direktni trošak kojim se pokriva režija i dobit
    // (npr. 1.15 znači +15%). Zadaje ga korisnik po predračunu.
    const koef = new Decimal(koeficijent);
    const zbirPoTipu = { MATERIJAL: new Decimal(0), RAD: new Decimal(0), MASINA: new Decimal(0) };

    // Za svaki resurs: trošak = utrošak (koliko ga treba po jedinici) × cijena,
    // pa to saberi u odgovarajući "koš" prema tipu resursa.
    for (const s of stavkeResursa) {
      const trosak = new Decimal(s.utrosak).times(new Decimal(s.cijena));
      zbirPoTipu[s.tip] = zbirPoTipu[s.tip].plus(trosak);
    }

    // Direktni trošak = materijal + rad + mašine. Jedinična cijena = direktni × koeficijent.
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
    // Saberi "ukupno" svih stavki -> osnovica. Zaokruži pa tek onda računaj PDV
    // (da PDV bude 17% baš od prikazane, zaokružene osnovice).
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

  /**
   * Potpun obračun jedne situacije (izvedeni radovi) - čista funkcija, bez baze.
   * Za svaku stavku računa kumulativu i iznose (ovaj put + kumulativno), pa
   * ukupne iznose ovaj put (sa PDV-om), odbijeni avans, zadržanu garanciju i
   * iznos za isplatu.
   *
   * Metodologija avansa je NEPROMIJENJENA u odnosu na raniju (inline) verziju:
   * avans se odbija srazmjerno omjeru izvršenja ugovora (kumulativna vrijednost
   * svih izvedenih radova / ukupna vrijednost predračuna bez PDV-a); ovaj put se
   * odbija razlika do onoga što je već odbijeno ranije. Jedina izmjena je
   * eksplicitna zaštita od dijeljenja nulom: ako je osnovica predračuna 0, omjer
   * izvršenja je 0 (umjesto da Decimal baci grešku).
   */
  izracunajSituaciju(ulaz: SituacijaObracunInput): SituacijaObracunRezultat {
    // 1) Po stavci: kumulativa i iznosi (ovaj put + kumulativno).
    const stavke: SituacijaStavkaObracun[] = ulaz.stavke.map((s) => {
      const kumulativnoIzvedeno = new Decimal(s.prethodnoKumulativno).plus(s.izvedenoOvajPut);
      const iznosOvajPut = this.izracunajUkupnoStavke(s.izvedenoOvajPut, s.jedinicnaCijena);
      const iznosKumulativno = this.izracunajUkupnoStavke(kumulativnoIzvedeno.toString(), s.jedinicnaCijena);
      return {
        stavkaPredracunaId: s.stavkaPredracunaId,
        izvedenoOvajPut: new Decimal(s.izvedenoOvajPut).toString(),
        kumulativnoIzvedeno: kumulativnoIzvedeno.toString(),
        jedinicnaCijena: new Decimal(s.jedinicnaCijena).toString(),
        iznosOvajPut,
        iznosKumulativno,
      };
    });

    // 2) Ukupni iznosi za ono što je izvedeno OVAJ put.
    const totaliOvajPut = this.izracunajTotals(stavke.map((s) => ({ ukupno: s.iznosOvajPut })));

    // 3) Avans (ako ugovor ima avans).
    let avansOdbijenOvajPut = "0.00";
    if (ulaz.avansProcenat !== undefined && ulaz.avansProcenat !== null) {
      const avansUkupno = this.izracunajGaranciju(ulaz.predracunUkupnoSaPdv, ulaz.avansProcenat);
      // Kumulativna vrijednost svih izvedenih radova = kumulative stavki iz ove
      // situacije + kumulative stavki koje nisu u ovoj situaciji (iz ranijih).
      const ukupnaKumulativnaVrijednost = stavke
        .reduce((acc, s) => acc.plus(s.iznosKumulativno), new Decimal(0))
        .plus(ulaz.kumulativnoNeukljucenih);
      const osnovica = new Decimal(ulaz.predracunUkupnoBezPdv);
      const omjerIzvrsenja = osnovica.isZero()
        ? new Decimal(0)
        : ukupnaKumulativnaVrijednost.dividedBy(osnovica);
      const avansKumulativnoSada = this.izracunajAvansKumulativno(avansUkupno, omjerIzvrsenja);
      avansOdbijenOvajPut = this.oduzmiIznose(avansKumulativnoSada, ulaz.avansVecOdbijen);
    }

    // 4) Garancija (zadržani polog) ovaj put = procenat osnovice izvedene ovaj put.
    const garancijaZadrzanaOvajPut =
      ulaz.garancijaProcenat !== undefined && ulaz.garancijaProcenat !== null
        ? this.izracunajGaranciju(totaliOvajPut.ukupnoBezPdv, ulaz.garancijaProcenat)
        : "0.00";

    // 5) Za isplatu = iznos ovaj put (sa PDV) − odbijeni avans − zadržana garancija.
    const nakonAvansa = this.oduzmiIznose(totaliOvajPut.ukupnoSaPdv, avansOdbijenOvajPut);
    const zaIsplatu = this.oduzmiIznose(nakonAvansa, garancijaZadrzanaOvajPut);

    return {
      stavke,
      ukupnoBezPdv: totaliOvajPut.ukupnoBezPdv,
      pdv: totaliOvajPut.pdv,
      ukupnoSaPdv: totaliOvajPut.ukupnoSaPdv,
      avansOdbijenOvajPut,
      garancijaZadrzanaOvajPut,
      zaIsplatu,
    };
  }
}
