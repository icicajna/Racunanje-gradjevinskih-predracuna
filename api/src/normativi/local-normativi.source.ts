import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import {
  NormativDetaljiDto,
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

  async searchNormativi(query: string): Promise<NormativSearchRezultatDto[]> {
    const q = query?.trim() ?? "";
    const normativi = await this.prisma.normativ.findMany({
      where: q
        ? {
            OR: [
              { sifra: { contains: q, mode: "insensitive" } },
              { naziv: { contains: q, mode: "insensitive" } },
            ],
          }
        : undefined,
      orderBy: { sifra: "asc" },
      take: 50,
    });

    return normativi.map((n) => ({
      id: n.id,
      sifra: n.sifra,
      naziv: n.naziv,
      jedinica: n.jedinica,
      grupaRadova: n.grupaRadova,
      demo: n.demo,
    }));
  }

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
        if (ia === -1 && ib === -1) return a.kljuc.localeCompare(b.kljuc, "bs");
        if (ia === -1) return 1;
        if (ib === -1) return -1;
        return ia - ib;
      });
  }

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
      demo: n.demo,
    }));
  }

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
