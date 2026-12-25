import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import {
  NormativDetaljiDto,
  NormativiOpseg,
  NormativiSource,
  NormativSearchRezultatDto,
  ResursDto,
  StabloCvorDto,
} from "./normativi-source.interface";

/** Logičan redoslijed vrsta radova u drill-down pregledu (ostale idu abecedno iza). */
const REDOSLIJED_VRSTA = [
  "ZEMLJANI RADOVI",
  "ZIDARSKI RADOVI",
  "BETONSKI RADOVI",
  "ARMIRAČKI RADOVI",
  "TESARSKI RADOVI",
  "ZAVRŠNI RADOVI",
  "NISKOGRADNJA",
  "MAŠINSKE INSTALACIJE",
  "ELEKTRO INSTALACIJE",
  "PROJEKTNA DOKUMENTACIJA",
];

/**
 * Implementacija NormativiSource nad lokalnom Postgres bazom (Prisma).
 * Koristi se dok se ne spoji postojeća baza korisnika - vidi README za
 * uputstvo kako napraviti ExternalNormativiSource.
 */
@Injectable()
export class LocalNormativiSource implements NormativiSource {
  constructor(private readonly prisma: PrismaService) {}

  // Pretraga: traži upit u šifri ILI nazivu (case-insensitive). Opcioni `opseg`
  // dodatno suzi pretragu na granu hijerarhije (vrsta/poglavlje/grupa) - tako
  // "pretraga unutar trenutne grane" koristi istu rutu, bez izmjena u bazi.
  // take:50 ograničava rezultat (baza ima 20.000+ normativa).
  async searchNormativi(
    query: string,
    opseg?: NormativiOpseg,
  ): Promise<NormativSearchRezultatDto[]> {
    const q = query?.trim() ?? "";
    const where: Prisma.NormativWhereInput = {};
    if (q) {
      where.OR = [
        { sifra: { contains: q, mode: "insensitive" } },
        { naziv: { contains: q, mode: "insensitive" } },
      ];
    }
    if (opseg?.vrsta) where.grupaRadova = opseg.vrsta;
    if (opseg?.poglavlje) where.poglavlje = opseg.poglavlje;
    if (opseg?.grupe) where.grupe = opseg.grupe;

    const normativi = await this.prisma.normativ.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      orderBy: { sifra: "asc" },
      take: 50,
    });

    return normativi.map((n) => ({
      id: n.id,
      sifra: n.sifra,
      naziv: n.naziv,
      jedinica: n.jedinica,
      grupaRadova: n.grupaRadova,
      poglavlje: n.poglavlje,
      grupe: n.grupe,
      demo: n.demo,
    }));
  }

  // Nivo 1 drill-downa: grupiši sve normative po vrsti rada i prebroji ih
  // (groupBy + _count je SQL GROUP BY). Rezultat poredaj logičnim redom iz
  // REDOSLIJED_VRSTA; vrste kojih tu nema idu abecedno iza (-1 = "nije u listi").
  async listVrsteRada(): Promise<StabloCvorDto[]> {
    const grupe = await this.prisma.normativ.groupBy({
      by: ["grupaRadova"],
      _count: { _all: true },
    });
    return grupe
      .map((g) => ({ kljuc: g.grupaRadova, broj: g._count._all }))
      .sort((a, b) => {
        const ia = REDOSLIJED_VRSTA.indexOf(a.kljuc);
        const ib = REDOSLIJED_VRSTA.indexOf(b.kljuc);
        if (ia === -1 && ib === -1) return a.kljuc.localeCompare(b.kljuc, "bs"); // oba van liste -> abecedno
        if (ia === -1) return 1; // a van liste -> iza b
        if (ib === -1) return -1; // b van liste -> iza a
        return ia - ib; // oba u listi -> po zadatom redoslijedu
      });
  }

  // Nivo 2: poglavlja unutar izabrane vrste rada (abecedno, bosanska kolacija).
  async listPoglavlja(vrstaRada: string): Promise<StabloCvorDto[]> {
    const grupe = await this.prisma.normativ.groupBy({
      by: ["poglavlje"],
      where: { grupaRadova: vrstaRada },
      _count: { _all: true },
    });
    return grupe
      .map((g) => ({ kljuc: g.poglavlje ?? "", broj: g._count._all }))
      .sort((a, b) => a.kljuc.localeCompare(b.kljuc, "bs"));
  }

  // Nivo 3: grupe unutar izabranog poglavlja (i vrste rada).
  async listGrupe(vrstaRada: string, poglavlje: string): Promise<StabloCvorDto[]> {
    const grupe = await this.prisma.normativ.groupBy({
      by: ["grupe"],
      where: { grupaRadova: vrstaRada, poglavlje },
      _count: { _all: true },
    });
    return grupe
      .map((g) => ({ kljuc: g.grupe ?? "", broj: g._count._all }))
      .sort((a, b) => a.kljuc.localeCompare(b.kljuc, "bs"));
  }

  // Nivo 4: konkretne pozicije u izabranoj grupi (puni podaci, ne samo broj).
  async listOperacije(
    vrstaRada: string,
    poglavlje: string,
    grupe: string,
  ): Promise<NormativSearchRezultatDto[]> {
    const normativi = await this.prisma.normativ.findMany({
      where: { grupaRadova: vrstaRada, poglavlje, grupe },
      orderBy: { naziv: "asc" },
    });
    return normativi.map((n) => ({
      id: n.id,
      sifra: n.sifra,
      naziv: n.naziv,
      jedinica: n.jedinica,
      grupaRadova: n.grupaRadova,
      poglavlje: n.poglavlje,
      grupe: n.grupe,
      demo: n.demo,
    }));
  }

  // Jedan normativ + sve njegove stavke + resurs svake stavke. include je
  // Prisma "join" - u jednom upitu povučemo normativ, njegove stavkeNormativa
  // i za svaku pripadni resurs (s cijenom), pa iz svega složimo DTO.
  async getNormativSaStavkama(sifra: string): Promise<NormativDetaljiDto | null> {
    const normativ = await this.prisma.normativ.findUnique({
      where: { sifra },
      include: { stavkeNormativa: { include: { resurs: true } } },
    });
    if (!normativ) return null;

    return {
      id: normativ.id,
      sifra: normativ.sifra,
      naziv: normativ.naziv,
      opis: normativ.opis,
      poglavlje: normativ.poglavlje,
      grupe: normativ.grupe,
      jedinica: normativ.jedinica,
      grupaRadova: normativ.grupaRadova,
      demo: normativ.demo,
      stavke: normativ.stavkeNormativa.map((s) => ({
        utrosak: s.utrosak.toString(),
        resurs: this.mapResurs(s.resurs),
      })),
    };
  }

  async getResurs(id: string): Promise<ResursDto | null> {
    const resurs = await this.prisma.resurs.findUnique({ where: { id } });
    return resurs ? this.mapResurs(resurs) : null;
  }

  async listResursi(): Promise<ResursDto[]> {
    const resursi = await this.prisma.resurs.findMany({ orderBy: { sifra: "asc" } });
    return resursi.map((r) => this.mapResurs(r));
  }

  // Promjena cijene resursa: upiši novu cijenu i zabilježi trenutak izmjene.
  // izvorCijene se upiše samo ako je proslijeđen (spread trik: ...(uslov && {polje})).
  async updateResursCijena(id: string, cijena: string, izvorCijene?: string): Promise<ResursDto> {
    const resurs = await this.prisma.resurs.update({
      where: { id },
      data: {
        cijena,
        cijenaAzurirana: new Date(),
        ...(izvorCijene !== undefined && { izvorCijene }),
      },
    });
    return this.mapResurs(resurs);
  }

  // Masovna izmjena cijena (uvoz cjenovnika) - sve u JEDNOJ transakciji, da baza
  // nikad ne ostane s dijelom ažuriranih cijena ako nešto zakaže. cijenaAzurirana
  // se postavi na isti trenutak za cijeli uvoz.
  async updateResursCijene(
    stavke: { id: string; cijena: string; izvorCijene?: string }[],
  ): Promise<void> {
    if (stavke.length === 0) return;
    const sada = new Date();
    await this.prisma.$transaction(
      stavke.map((s) =>
        this.prisma.resurs.update({
          where: { id: s.id },
          data: {
            cijena: s.cijena,
            cijenaAzurirana: sada,
            ...(s.izvorCijene !== undefined && { izvorCijene: s.izvorCijene }),
          },
        }),
      ),
    );
  }

  // Pretvori zapis resursa iz baze u DTO za frontend: Decimal/Date se serijalizuju
  // u string (cijena) i ISO datum (cijenaAzurirana) radi tačnosti i jednoznačnosti.
  private mapResurs(r: {
    id: string;
    tip: string;
    sifra: string;
    naziv: string;
    jedinica: string;
    cijena: { toString(): string };
    cijenaAzurirana: Date;
    izvorCijene: string | null;
    demo: boolean;
  }): ResursDto {
    return {
      id: r.id,
      tip: r.tip as ResursDto["tip"],
      sifra: r.sifra,
      naziv: r.naziv,
      jedinica: r.jedinica,
      cijena: r.cijena.toString(),
      cijenaAzurirana: r.cijenaAzurirana.toISOString(),
      izvorCijene: r.izvorCijene,
      demo: r.demo,
    };
  }
}
