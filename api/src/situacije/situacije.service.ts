import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import Decimal from "decimal.js";
import { Predracun, Situacija, StavkaPredracuna, StavkaSituacije } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { PredracuniService } from "../predracuni/predracuni.service";
import { ObracunService } from "../obracun/obracun.service";
import { CreateSituacijaDto } from "./dto/create-situacija.dto";

// Trovrijednosni iznos (bez PDV-a / PDV / sa PDV-om) - koristi se u zbirnim
// redovima zvaničnog obrasca situacije.
export interface TrovrijednosniIznos {
  bezPdv: string;
  pdv: string;
  saPdv: string;
}

// Kompletan skup podataka za zvanični PDF situacije (kumulativni obračun).
export interface SituacijaZaPdf {
  situacija: Situacija & {
    predracun: Predracun;
    stavke: (StavkaSituacije & { stavkaPredracuna: StavkaPredracuna })[];
  };
  /** Ugovorena vrijednost radova (ukupno iz predračuna). */
  ugovorena: TrovrijednosniIznos;
  /** Ukupna vrijednost obavljenih radova zaključno sa OVOM situacijom. */
  obavljenoKumulativno: TrovrijednosniIznos;
  /** Vrijednost radova po prethodnoj situaciji (kumulativno prije ove). */
  prethodna: TrovrijednosniIznos;
  /** Neto vrijednost radova po OVOJ situaciji. */
  ovaSituacija: TrovrijednosniIznos;
  /** Obračun plaćanja (donji lijevi blok obrasca). */
  placanje: {
    ukupnaVrijednost: string;
    doSadaPlaceno: string;
    avansObracunatUkupno: string;
    ostajeZaPlatiti: string;
  };
  /** Obračun avansa (donji desni blok obrasca). */
  avans: {
    primljeno: string;
    uPrethodnim: string;
    uOvoj: string;
    ukupnoObracunato: string;
    ostaje: string;
  };
}

/**
 * Situacija = obračun STVARNO izvedenih količina radova po izdatom predračunu,
 * u nekom periodu gradnje. Firma periodično pravi "privremene" situacije (šta je
 * urađeno od prošlog puta), a na kraju "okončanu" (završni obračun). Svaka
 * situacija vodi KUMULATIVNO koliko je ukupno izvedeno i, ako ugovor ima avans
 * i garanciju, računa koliko se avansa odbija i garancije zadržava ovaj put.
 */
@Injectable()
export class SituacijeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly predracuniService: PredracuniService,
    private readonly obracun: ObracunService,
  ) {}

  async create(predracunId: string, dto: CreateSituacijaDto) {
    // Situacija se pravi samo za IZDAT predračun (ugovor je "zaključan").
    const predracun = await this.predracuniService.ensureExists(predracunId);
    this.predracuniService.ensureIzdat(predracun);

    // Dohvati sve ranije situacije (sa stavkama) JEDNIM upitom; ako već postoji
    // okončana, obračun je gotov.
    const postojeceSituacije = await this.prisma.situacija.findMany({
      where: { predracunId },
      orderBy: { broj: "asc" },
      include: { stavke: true },
    });
    if (postojeceSituacije.some((s) => s.tip === "OKONCANA")) {
      throw new BadRequestException("Predračun već ima okončanu situaciju - obračun je zaključen.");
    }

    // Posljednja (najnovija) ranija stavka situacije po stavci predračuna. Gradimo
    // mapu iz već dohvaćenih situacija (poredane po broju rastuće -> zadnji upis
    // pobjeđuje = najveći broj). Time izbjegavamo N+1 upite (ranije je bio po jedan
    // findFirst za svaku stavku i za svaku neuključenu stavku).
    const prethodnePoStavci = new Map<string, (typeof postojeceSituacije)[number]["stavke"][number]>();
    for (const sit of postojeceSituacije) {
      for (const st of sit.stavke) {
        prethodnePoStavci.set(st.stavkaPredracunaId, st);
      }
    }

    // Mapa stavki predračuna po id-u, za provjeru pripadnosti i dohvat cijena.
    const predracunDetalji = await this.predracuniService.findOne(predracunId);
    const stavkeMap = new Map(predracunDetalji.stavke.map((s) => [s.id, s]));

    // Pripremi ulaz za obračun: po jedna stavka iz zahtjeva, sa cijenom iz
    // predračuna i dosadašnjom kumulativom iz mape (bez dodatnih upita).
    const ulazStavke = dto.stavke.map((red) => {
      const stavkaPredracuna = stavkeMap.get(red.stavkaPredracunaId);
      if (!stavkaPredracuna) {
        throw new BadRequestException(`Stavka "${red.stavkaPredracunaId}" ne pripada ovom predračunu.`);
      }
      const prethodna = prethodnePoStavci.get(red.stavkaPredracunaId);
      return {
        stavkaPredracunaId: red.stavkaPredracunaId,
        izvedenoOvajPut: red.izvedenoOvajPut,
        jedinicnaCijena: stavkaPredracuna.jedinicnaCijena,
        prethodnoKumulativno: prethodna ? prethodna.kumulativnoIzvedeno.toString() : "0",
      };
    });

    // Kumulativna vrijednost stavki koje NISU u ovoj situaciji (za tačan % izvršenja
    // cijelog projekta) - iz već dohvaćene mape, ponovo bez upita.
    const ukljuceneIds = new Set(dto.stavke.map((s) => s.stavkaPredracunaId));
    let kumulativnoNeukljucenih = new Decimal(0);
    for (const stavka of predracunDetalji.stavke) {
      if (ukljuceneIds.has(stavka.id)) continue;
      const prethodna = prethodnePoStavci.get(stavka.id);
      if (prethodna) {
        kumulativnoNeukljucenih = kumulativnoNeukljucenih.plus(prethodna.iznosKumulativno.toString());
      }
    }

    // Avans već odbijen u ranijim situacijama (za deltu ovaj put).
    const avansVecOdbijen = postojeceSituacije
      .reduce((acc, s) => acc.plus(s.avansOdbijenOvajPut.toString()), new Decimal(0))
      .toString();

    // Sva matematika situacije je u ObracunService-u (čisto, testabilno).
    const rezultat = this.obracun.izracunajSituaciju({
      stavke: ulazStavke,
      kumulativnoNeukljucenih: kumulativnoNeukljucenih.toString(),
      predracunUkupnoBezPdv: predracunDetalji.totals.ukupnoBezPdv,
      predracunUkupnoSaPdv: predracunDetalji.totals.ukupnoSaPdv,
      avansProcenat: predracun.avansProcenat?.toString() ?? null,
      garancijaProcenat: predracun.garancijaProcenat?.toString() ?? null,
      avansVecOdbijen,
    });

    // Redni broj nove situacije = broj zadnje + 1.
    const zadnjaSituacija = postojeceSituacije[postojeceSituacije.length - 1];
    const broj = (zadnjaSituacija?.broj ?? 0) + 1;

    const situacija = await this.prisma.situacija.create({
      data: {
        predracunId,
        broj,
        tip: dto.tip,
        periodOd: dto.periodOd ? new Date(dto.periodOd) : undefined,
        periodDo: dto.periodDo ? new Date(dto.periodDo) : undefined,
        napomena: dto.napomena,
        ukupnoBezPdv: rezultat.ukupnoBezPdv,
        pdv: rezultat.pdv,
        ukupnoSaPdv: rezultat.ukupnoSaPdv,
        avansOdbijenOvajPut: rezultat.avansOdbijenOvajPut,
        garancijaZadrzanaOvajPut: rezultat.garancijaZadrzanaOvajPut,
        zaIsplatu: rezultat.zaIsplatu,
        stavke: { createMany: { data: rezultat.stavke } },
      },
    });

    return this.findOne(situacija.id);
  }

  // Sve situacije jednog predračuna, poredane po broju (1, 2, 3...).
  async findAllZaPredracun(predracunId: string) {
    await this.predracuniService.ensureExists(predracunId);
    const situacije = await this.prisma.situacija.findMany({
      where: { predracunId },
      orderBy: { broj: "asc" },
      include: { stavke: { include: { stavkaPredracuna: true } } },
    });
    return situacije.map((s) => this.toResponseDto(s));
  }

  async findOne(id: string) {
    const situacija = await this.prisma.situacija.findUnique({
      where: { id },
      include: { stavke: { include: { stavkaPredracuna: true } } },
    });
    if (!situacija) {
      throw new NotFoundException("Situacija nije pronađena.");
    }
    return this.toResponseDto(situacija);
  }

  // Brisanje situacije. Dozvoljeno samo za POSLJEDNJU (najveći broj) jer bi
  // brisanje neke ranije pokvarilo kumulativni obračun svih kasnijih.
  async remove(id: string) {
    const situacija = await this.prisma.situacija.findUnique({ where: { id } });
    if (!situacija) {
      throw new NotFoundException("Situacija nije pronađena.");
    }
    const najveciBroj = await this.prisma.situacija.aggregate({
      where: { predracunId: situacija.predracunId },
      _max: { broj: true },
    });
    if (situacija.broj !== najveciBroj._max.broj) {
      throw new BadRequestException(
        "Može se obrisati samo posljednja situacija za ovaj predračun (da se ne pokvari kumulativni obračun).",
      );
    }
    await this.prisma.situacija.delete({ where: { id } });
  }

  /**
   * Svi podaci za zvanični PDF situacije: sama situacija (sa stavkama), ugovorena
   * vrijednost (iz predračuna), kumulativne vrijednosti (do ove i do prethodne
   * situacije), te obračun plaćanja i avansa. Sav novac se sabira preko Decimal-a.
   */
  async getPodaciZaPdf(id: string): Promise<SituacijaZaPdf> {
    const situacija = await this.prisma.situacija.findUnique({
      where: { id },
      include: { predracun: true, stavke: { include: { stavkaPredracuna: true } } },
    });
    if (!situacija) {
      throw new NotFoundException("Situacija nije pronađena.");
    }

    // Sve situacije predračuna (za kumulativne zbirove po broju).
    const sveSituacije = await this.prisma.situacija.findMany({
      where: { predracunId: situacija.predracunId },
      orderBy: { broj: "asc" },
      select: { broj: true, ukupnoBezPdv: true, pdv: true, ukupnoSaPdv: true, avansOdbijenOvajPut: true },
    });

    // Ugovorena vrijednost = ukupno iz predračuna.
    const predracunDetalji = await this.predracuniService.findOne(situacija.predracunId);
    const ugovorena: TrovrijednosniIznos = {
      bezPdv: predracunDetalji.totals.ukupnoBezPdv,
      pdv: predracunDetalji.totals.pdv,
      saPdv: predracunDetalji.totals.ukupnoSaPdv,
    };

    // Zbir (bez PDV/PDV/sa PDV) situacija čiji broj zadovoljava uslov.
    const zbir = (uslov: (broj: number) => boolean): TrovrijednosniIznos => {
      let b = new Decimal(0);
      let p = new Decimal(0);
      let s = new Decimal(0);
      for (const x of sveSituacije) {
        if (!uslov(x.broj)) continue;
        b = b.plus(x.ukupnoBezPdv.toString());
        p = p.plus(x.pdv.toString());
        s = s.plus(x.ukupnoSaPdv.toString());
      }
      return { bezPdv: b.toFixed(2), pdv: p.toFixed(2), saPdv: s.toFixed(2) };
    };

    const obavljenoKumulativno = zbir((broj) => broj <= situacija.broj);
    const prethodna = zbir((broj) => broj < situacija.broj);
    const ovaSituacija: TrovrijednosniIznos = {
      bezPdv: new Decimal(situacija.ukupnoBezPdv.toString()).toFixed(2),
      pdv: new Decimal(situacija.pdv.toString()).toFixed(2),
      saPdv: new Decimal(situacija.ukupnoSaPdv.toString()).toFixed(2),
    };

    // Avans: primljeni = procenat avansa × ugovorena vrijednost sa PDV-om (ista
    // osnovica kao u obračunu situacije); obračunato = zbir "odbijeno ovaj put".
    const avansProcenat = predracunDetalji.avansProcenat;
    const primljeniAvans = avansProcenat
      ? this.obracun.izracunajGaranciju(ugovorena.saPdv, avansProcenat)
      : "0.00";
    const zbirAvansa = (uslov: (broj: number) => boolean): string => {
      let a = new Decimal(0);
      for (const x of sveSituacije) if (uslov(x.broj)) a = a.plus(x.avansOdbijenOvajPut.toString());
      return a.toFixed(2);
    };
    const avansUPrethodnim = zbirAvansa((broj) => broj < situacija.broj);
    const avansUOvoj = new Decimal(situacija.avansOdbijenOvajPut.toString()).toFixed(2);
    const avansUkupnoObracunato = new Decimal(avansUPrethodnim).plus(avansUOvoj).toFixed(2);
    const avansOstaje = new Decimal(primljeniAvans).minus(avansUkupnoObracunato).toFixed(2);

    return {
      situacija,
      ugovorena,
      obavljenoKumulativno,
      prethodna,
      ovaSituacija,
      placanje: {
        ukupnaVrijednost: obavljenoKumulativno.saPdv,
        doSadaPlaceno: prethodna.saPdv,
        avansObracunatUkupno: avansUkupnoObracunato,
        ostajeZaPlatiti: new Decimal(situacija.zaIsplatu.toString()).toFixed(2),
      },
      avans: {
        primljeno: primljeniAvans,
        uPrethodnim: avansUPrethodnim,
        uOvoj: avansUOvoj,
        ukupnoObracunato: avansUkupnoObracunato,
        ostaje: avansOstaje,
      },
    };
  }

  // Pretvara zapis situacije (s Decimal poljima) u oblik za frontend: Decimal ->
  // string, a svaka stavka dobije i podatke iz pripadne stavke predračuna
  // (šifra, opis, jedinica, ugovorena količina) radi prikaza u tabeli/PDF-u.
  private toResponseDto(situacija: {
    id: string;
    predracunId: string;
    broj: number;
    tip: string;
    datum: Date;
    periodOd: Date | null;
    periodDo: Date | null;
    napomena: string | null;
    ukupnoBezPdv: { toString(): string };
    pdv: { toString(): string };
    ukupnoSaPdv: { toString(): string };
    avansOdbijenOvajPut: { toString(): string };
    garancijaZadrzanaOvajPut: { toString(): string };
    zaIsplatu: { toString(): string };
    stavke: Array<{
      id: string;
      stavkaPredracunaId: string;
      izvedenoOvajPut: { toString(): string };
      kumulativnoIzvedeno: { toString(): string };
      jedinicnaCijena: { toString(): string };
      iznosOvajPut: { toString(): string };
      iznosKumulativno: { toString(): string };
      stavkaPredracuna: { sifra: string; opis: string; jedinica: string; grupaRadova: string; kolicina: { toString(): string } };
    }>;
  }) {
    return {
      id: situacija.id,
      predracunId: situacija.predracunId,
      broj: situacija.broj,
      tip: situacija.tip,
      datum: situacija.datum,
      periodOd: situacija.periodOd,
      periodDo: situacija.periodDo,
      napomena: situacija.napomena,
      ukupnoBezPdv: situacija.ukupnoBezPdv.toString(),
      pdv: situacija.pdv.toString(),
      ukupnoSaPdv: situacija.ukupnoSaPdv.toString(),
      avansOdbijenOvajPut: situacija.avansOdbijenOvajPut.toString(),
      garancijaZadrzanaOvajPut: situacija.garancijaZadrzanaOvajPut.toString(),
      zaIsplatu: situacija.zaIsplatu.toString(),
      stavke: situacija.stavke.map((s) => ({
        id: s.id,
        stavkaPredracunaId: s.stavkaPredracunaId,
        sifra: s.stavkaPredracuna.sifra,
        opis: s.stavkaPredracuna.opis,
        jedinica: s.stavkaPredracuna.jedinica,
        grupaRadova: s.stavkaPredracuna.grupaRadova,
        ugovorenaKolicina: s.stavkaPredracuna.kolicina.toString(),
        izvedenoOvajPut: s.izvedenoOvajPut.toString(),
        kumulativnoIzvedeno: s.kumulativnoIzvedeno.toString(),
        jedinicnaCijena: s.jedinicnaCijena.toString(),
        iznosOvajPut: s.iznosOvajPut.toString(),
        iznosKumulativno: s.iznosKumulativno.toString(),
      })),
    };
  }
}
