import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import Decimal from "decimal.js";
import { PrismaService } from "../prisma/prisma.service";
import { PredracuniService } from "../predracuni/predracuni.service";
import { ObracunService } from "../obracun/obracun.service";
import { CreateSituacijaDto } from "./dto/create-situacija.dto";

@Injectable()
export class SituacijeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly predracuniService: PredracuniService,
    private readonly obracun: ObracunService,
  ) {}

  async create(predracunId: string, dto: CreateSituacijaDto) {
    const predracun = await this.predracuniService.ensureExists(predracunId);
    this.predracuniService.ensureIzdat(predracun);

    const postojeceSituacije = await this.prisma.situacija.findMany({
      where: { predracunId },
      orderBy: { broj: "asc" },
      include: { stavke: true },
    });
    if (postojeceSituacije.some((s) => s.tip === "OKONCANA")) {
      throw new BadRequestException("Predračun već ima okončanu situaciju - obračun je zaključen.");
    }

    const predracunDetalji = await this.predracuniService.findOne(predracunId);
    const stavkeMap = new Map(predracunDetalji.stavke.map((s) => [s.id, s]));

    const stavkeZaUpis = [];
    for (const red of dto.stavke) {
      const stavkaPredracuna = stavkeMap.get(red.stavkaPredracunaId);
      if (!stavkaPredracuna) {
        throw new BadRequestException(`Stavka "${red.stavkaPredracunaId}" ne pripada ovom predračunu.`);
      }

      const prethodna = await this.prisma.stavkaSituacije.findFirst({
        where: { stavkaPredracunaId: red.stavkaPredracunaId, situacija: { predracunId } },
        orderBy: { situacija: { broj: "desc" } },
      });
      const prethodnoKumulativno = prethodna ? new Decimal(prethodna.kumulativnoIzvedeno.toString()) : new Decimal(0);
      const kumulativnoIzvedeno = prethodnoKumulativno.plus(red.izvedenoOvajPut);

      const jedinicnaCijena = stavkaPredracuna.jedinicnaCijena;
      const iznosOvajPut = this.obracun.izracunajUkupnoStavke(red.izvedenoOvajPut, jedinicnaCijena);
      const iznosKumulativno = this.obracun.izracunajUkupnoStavke(
        kumulativnoIzvedeno.toString(),
        jedinicnaCijena,
      );

      stavkeZaUpis.push({
        stavkaPredracunaId: red.stavkaPredracunaId,
        izvedenoOvajPut: red.izvedenoOvajPut,
        kumulativnoIzvedeno: kumulativnoIzvedeno.toString(),
        jedinicnaCijena,
        iznosOvajPut,
        iznosKumulativno,
      });
    }

    const totaliOvajPut = this.obracun.izracunajTotals(stavkeZaUpis.map((s) => ({ ukupno: s.iznosOvajPut })));

    let avansOdbijenOvajPut = "0.00";
    if (predracun.avansProcenat) {
      const avansUkupno = this.obracun.izracunajGaranciju(
        predracunDetalji.totals.ukupnoSaPdv,
        predracun.avansProcenat.toString(),
      );
      // % izvršenja mora biti na osnovu CIJELOG projekta (sve stavke predračuna do
      // sada), ne samo stavki uključenih u ovu situaciju - inače avans ispadne
      // pogrešan (čak i negativan) čim situacija ne pokriva baš sve pozicije.
      const ukljuceneIds = new Set(stavkeZaUpis.map((s) => s.stavkaPredracunaId));
      let ukupnaKumulativnaVrijednost = stavkeZaUpis.reduce(
        (acc, s) => acc.plus(s.iznosKumulativno),
        new Decimal(0),
      );
      for (const stavka of predracunDetalji.stavke) {
        if (ukljuceneIds.has(stavka.id)) continue;
        const prethodna = await this.prisma.stavkaSituacije.findFirst({
          where: { stavkaPredracunaId: stavka.id, situacija: { predracunId } },
          orderBy: { situacija: { broj: "desc" } },
        });
        if (prethodna) {
          ukupnaKumulativnaVrijednost = ukupnaKumulativnaVrijednost.plus(prethodna.iznosKumulativno.toString());
        }
      }
      const omjerIzvrsenja = ukupnaKumulativnaVrijednost.dividedBy(predracunDetalji.totals.ukupnoBezPdv);
      const avansKumulativnoSada = this.obracun.izracunajAvansKumulativno(avansUkupno, omjerIzvrsenja.toString());
      const avansVecOdbijen = postojeceSituacije
        .reduce((acc, s) => acc.plus(s.avansOdbijenOvajPut.toString()), new Decimal(0))
        .toString();
      avansOdbijenOvajPut = this.obracun.oduzmiIznose(avansKumulativnoSada, avansVecOdbijen);
    }

    const garancijaZadrzanaOvajPut = predracun.garancijaProcenat
      ? this.obracun.izracunajGaranciju(totaliOvajPut.ukupnoBezPdv, predracun.garancijaProcenat.toString())
      : "0.00";

    const nakonAvansa = this.obracun.oduzmiIznose(totaliOvajPut.ukupnoSaPdv, avansOdbijenOvajPut);
    const zaIsplatu = this.obracun.oduzmiIznose(nakonAvansa, garancijaZadrzanaOvajPut);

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
        ukupnoBezPdv: totaliOvajPut.ukupnoBezPdv,
        pdv: totaliOvajPut.pdv,
        ukupnoSaPdv: totaliOvajPut.ukupnoSaPdv,
        avansOdbijenOvajPut,
        garancijaZadrzanaOvajPut,
        zaIsplatu,
        stavke: { createMany: { data: stavkeZaUpis } },
      },
    });

    return this.findOne(situacija.id);
  }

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

  /** Sirova situacija sa predračunom - koristi export modul za PDF. */
  async getRawForExport(id: string) {
    const situacija = await this.prisma.situacija.findUnique({
      where: { id },
      include: {
        predracun: true,
        stavke: { include: { stavkaPredracuna: true } },
      },
    });
    if (!situacija) {
      throw new NotFoundException("Situacija nije pronađena.");
    }
    return situacija;
  }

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
