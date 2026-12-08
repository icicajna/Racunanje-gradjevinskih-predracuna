import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { PredracuniService } from "../predracuni/predracuni.service";
import { CreateDnevnikUnosDto } from "./dto/create-dnevnik-unos.dto";

@Injectable()
export class DnevnikService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly predracuniService: PredracuniService,
  ) {}

  async create(predracunId: string, dto: CreateDnevnikUnosDto, autor: string) {
    await this.predracuniService.ensureExists(predracunId);
    return this.prisma.dnevnikUnos.create({
      data: {
        predracunId,
        datum: dto.datum ? new Date(dto.datum) : new Date(),
        vremenskiUslovi: dto.vremenskiUslovi,
        brojRadnika: dto.brojRadnika,
        mehanizacija: dto.mehanizacija,
        opisRadova: dto.opisRadova,
        materijalIsporucen: dto.materijalIsporucen,
        napomena: dto.napomena,
        autor,
      },
    });
  }

  async findAllZaPredracun(predracunId: string) {
    await this.predracuniService.ensureExists(predracunId);
    return this.prisma.dnevnikUnos.findMany({
      where: { predracunId },
      orderBy: [{ datum: "desc" }, { createdAt: "desc" }],
    });
  }

  /** Dozvoljava brisanje samo posljednjeg (hronološki najnovijeg) unosa - dnevnik je append-only. */
  async remove(id: string) {
    const unos = await this.prisma.dnevnikUnos.findUnique({ where: { id } });
    if (!unos) {
      throw new NotFoundException("Unos u dnevnik nije pronađen.");
    }
    const najnoviji = await this.prisma.dnevnikUnos.findFirst({
      where: { predracunId: unos.predracunId },
      orderBy: { createdAt: "desc" },
    });
    if (najnoviji?.id !== unos.id) {
      throw new BadRequestException(
        "Može se obrisati samo posljednji unos u dnevniku (da ostane pouzdan hronološki zapis).",
      );
    }
    await this.prisma.dnevnikUnos.delete({ where: { id } });
  }
}
