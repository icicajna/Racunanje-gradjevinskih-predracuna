import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateClanakDto } from "./dto/create-clanak.dto";
import { UpdateClanakDto } from "./dto/update-clanak.dto";

@Injectable()
export class ClanciService {
  constructor(private readonly prisma: PrismaService) {}

  /** Javna lista - samo objavljeni članci. */
  findAllObjavljeni() {
    return this.prisma.clanak.findMany({
      where: { objavljen: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async findOneObjavljen(id: string) {
    const clanak = await this.prisma.clanak.findFirst({ where: { id, objavljen: true } });
    if (!clanak) {
      throw new NotFoundException("Članak nije pronađen.");
    }
    return clanak;
  }

  /** Za zaposlenike - svi članci, uključujući neobjavljene (u pripremi). */
  findAllZaUredjivanje() {
    return this.prisma.clanak.findMany({ orderBy: { createdAt: "desc" } });
  }

  create(dto: CreateClanakDto) {
    return this.prisma.clanak.create({ data: dto });
  }

  async update(id: string, dto: UpdateClanakDto) {
    await this.ensureExists(id);
    return this.prisma.clanak.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.ensureExists(id);
    await this.prisma.clanak.delete({ where: { id } });
  }

  private async ensureExists(id: string) {
    const clanak = await this.prisma.clanak.findUnique({ where: { id } });
    if (!clanak) {
      throw new NotFoundException("Članak nije pronađen.");
    }
    return clanak;
  }
}
