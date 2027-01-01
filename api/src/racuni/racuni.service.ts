import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { ObracunService } from "../obracun/obracun.service";
import { CreateRacunDto } from "./dto/create-racun.dto";
import { UpdateRacunDto } from "./dto/update-racun.dto";

/**
 * Servis za račune (fakture). Svaki račun se izdaje za tačno JEDNU situaciju i
 * nosi iznos "za isplatu" iz te situacije. Prati se status plaćanja. Numeracija
 * je "RN-GODINA-NNN", analogno predračunima.
 */
@Injectable()
export class RacuniService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly obracun: ObracunService,
  ) {}

  // Kreiraj račun za situaciju. Jedna situacija smije imati najviše jedan račun.
  async create(situacijaId: string, dto: CreateRacunDto) {
    const situacija = await this.prisma.situacija.findUnique({
      where: { id: situacijaId },
      include: { racun: true },
    });
    if (!situacija) {
      throw new NotFoundException("Situacija nije pronađena.");
    }
    if (situacija.racun) {
      throw new BadRequestException("Ova situacija već ima izdat račun.");
    }

    // Sljedeći broj računa u godini (RN-2026-001, 002, ...).
    const godina = new Date().getFullYear();
    const brojUGodini = await this.prisma.racun.count({
      where: { broj: { startsWith: `RN-${godina}-` } },
    });
    const broj = this.obracun.generisiBrojPredracuna(godina, brojUGodini + 1, "RN");

    // Iznos računa = "za isplatu" iz situacije (nakon avansa i garancije).
    const racun = await this.prisma.racun.create({
      data: {
        situacijaId,
        predracunId: situacija.predracunId,
        broj,
        rokPlacanja: dto.rokPlacanja ? new Date(dto.rokPlacanja) : undefined,
        iznos: situacija.zaIsplatu,
        napomena: dto.napomena,
      },
    });
    return this.findOne(racun.id);
  }

  // Svi računi vezani za predračun (kroz njegove situacije).
  async findAllZaPredracun(predracunId: string) {
    const racuni = await this.prisma.racun.findMany({
      where: { predracunId },
      include: { situacija: { select: { broj: true, tip: true } } },
      orderBy: { datum: "asc" },
    });
    return racuni.map((r) => this.toResponseDto(r));
  }

  async findOne(id: string) {
    const racun = await this.prisma.racun.findUnique({
      where: { id },
      include: { situacija: { select: { broj: true, tip: true } } },
    });
    if (!racun) {
      throw new NotFoundException("Račun nije pronađen.");
    }
    return this.toResponseDto(racun);
  }

  // Izmjena računa - uglavnom status plaćanja i koliko je plaćeno, rok i napomena.
  async update(id: string, dto: UpdateRacunDto) {
    const postojeci = await this.prisma.racun.findUnique({ where: { id } });
    if (!postojeci) {
      throw new NotFoundException("Račun nije pronađen.");
    }
    await this.prisma.racun.update({
      where: { id },
      data: {
        ...(dto.status !== undefined && { status: dto.status }),
        ...(dto.placenoIznos !== undefined && { placenoIznos: dto.placenoIznos }),
        ...(dto.rokPlacanja !== undefined && { rokPlacanja: new Date(dto.rokPlacanja) }),
        ...(dto.napomena !== undefined && { napomena: dto.napomena }),
      },
    });
    return this.findOne(id);
  }

  /** Sirov račun sa situacijom (i njenim stavkama) i predračunom - za PDF izvoz. */
  async getRawForExport(id: string) {
    const racun = await this.prisma.racun.findUnique({
      where: { id },
      include: {
        situacija: { include: { stavke: { include: { stavkaPredracuna: true } } } },
        predracun: true,
      },
    });
    if (!racun) {
      throw new NotFoundException("Račun nije pronađen.");
    }
    return racun;
  }

  // Pretvori zapis računa u oblik za frontend (Decimal -> string) i dodaj
  // broj/tip pripadne situacije radi lakšeg prikaza.
  private toResponseDto(racun: {
    id: string;
    situacijaId: string;
    predracunId: string;
    broj: string;
    datum: Date;
    rokPlacanja: Date | null;
    iznos: { toString(): string };
    status: string;
    placenoIznos: { toString(): string };
    napomena: string | null;
    createdAt: Date;
    situacija: { broj: number; tip: string };
  }) {
    return {
      id: racun.id,
      situacijaId: racun.situacijaId,
      predracunId: racun.predracunId,
      broj: racun.broj,
      datum: racun.datum,
      rokPlacanja: racun.rokPlacanja,
      iznos: racun.iznos.toString(),
      status: racun.status,
      placenoIznos: racun.placenoIznos.toString(),
      napomena: racun.napomena,
      brojSituacije: racun.situacija.broj,
      tipSituacije: racun.situacija.tip,
    };
  }
}
