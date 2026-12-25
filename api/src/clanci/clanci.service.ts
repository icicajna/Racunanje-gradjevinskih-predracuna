import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateClanakDto } from "./dto/create-clanak.dto";
import { UpdateClanakDto } from "./dto/update-clanak.dto";

/**
 * Servis za članke (informativni tekstovi). Članak ima polje "objavljen":
 * javnost vidi samo objavljene, a zaposlenici vide i one u pripremi i mogu ih
 * uređivati. create/update primaju DTO direktno kao data jer se polja poklapaju.
 */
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

  // Kreiranje članka (samo za zaposlenike).
  create(dto: CreateClanakDto) {
    return this.prisma.clanak.create({ data: dto });
  }

  // Izmjena postojećeg članka.
  async update(id: string, dto: UpdateClanakDto) {
    await this.ensureExists(id);
    return this.prisma.clanak.update({ where: { id }, data: dto });
  }

  // Brisanje članka.
  async remove(id: string) {
    await this.ensureExists(id);
    await this.prisma.clanak.delete({ where: { id } });
  }

  // Provjeri da članak postoji ili baci 404 (koriste ga update i remove).
  private async ensureExists(id: string) {
    const clanak = await this.prisma.clanak.findUnique({ where: { id } });
    if (!clanak) {
      throw new NotFoundException("Članak nije pronađen.");
    }
    return clanak;
  }
}
