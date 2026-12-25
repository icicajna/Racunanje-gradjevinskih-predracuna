import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import Decimal from "decimal.js";
import { PrismaService } from "../prisma/prisma.service";
import { PredracuniService } from "../predracuni/predracuni.service";
import { ObracunService } from "../obracun/obracun.service";
import { CreateSituacijaDto } from "./dto/create-situacija.dto";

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
