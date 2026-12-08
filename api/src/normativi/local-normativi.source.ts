import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import {
  NormativDetaljiDto,
  NormativiSource,
  NormativSearchRezultatDto,
  ResursDto,
} from "./normativi-source.interface";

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
