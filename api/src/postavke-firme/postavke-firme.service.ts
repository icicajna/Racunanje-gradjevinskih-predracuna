import { Injectable } from "@nestjs/common";
import { PostavkeFirme } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { UpsertPostavkeFirmeDto } from "./dto/upsert-postavke-firme.dto";

// Jedinstveni red postavki firme (id = "firma"). Get vraća postojeći red ili null
// (firma još nije popunila podatke); upsert kreira/ažurira taj jedan red.
const ID_FIRME = "firma";

@Injectable()
export class PostavkeFirmeService {
  constructor(private readonly prisma: PrismaService) {}

  /** Trenutne postavke firme ili null ako još nisu unesene. */
  async get(): Promise<PostavkeFirme | null> {
    return this.prisma.postavkeFirme.findUnique({ where: { id: ID_FIRME } });
  }

  /** Kreiraj ili ažuriraj jedinstveni red postavki firme. */
  async upsert(dto: UpsertPostavkeFirmeDto): Promise<PostavkeFirme> {
    return this.prisma.postavkeFirme.upsert({
      where: { id: ID_FIRME },
      create: { id: ID_FIRME, ...dto },
      update: { ...dto },
    });
  }
}
