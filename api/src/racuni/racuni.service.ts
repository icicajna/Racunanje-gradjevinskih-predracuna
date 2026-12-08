import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { ObracunService } from "../obracun/obracun.service";
import { CreateRacunDto } from "./dto/create-racun.dto";
import { UpdateRacunDto } from "./dto/update-racun.dto";

@Injectable()
export class RacuniService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly obracun: ObracunService,
  ) {}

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

    const godina = new Date().getFullYear();
    const brojUGodini = await this.prisma.racun.count({
      where: { broj: { startsWith: `RN-${godina}-` } },
    });
    const broj = this.obracun.generisiBrojPredracuna(godina, brojUGodini + 1, "RN");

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

  /** Sirov račun sa situacijom i predračunom - koristi export modul za PDF. */
  async getRawForExport(id: string) {
    const racun = await this.prisma.racun.findUnique({
      where: { id },
      include: { situacija: true, predracun: true },
    });
    if (!racun) {
      throw new NotFoundException("Račun nije pronađen.");
    }
    return racun;
  }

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
