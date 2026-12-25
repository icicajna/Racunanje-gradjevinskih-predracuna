import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

/**
 * PrismaService je naš most prema bazi podataka (PostgreSQL).
 *
 * Nasljeđuje Prisma klijent (koji ima metode poput `this.predracuni.findMany()`),
 * a mi ga samo "upakujemo" kao NestJS servis da ga drugi servisi mogu dobiti
 * kroz konstruktor (dependency injection). Jedna instanca se dijeli kroz cijelu
 * aplikaciju, pa svi dijele isti bazen konekcija prema bazi.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  // Kad se modul podigne (start servera), otvori konekciju prema bazi.
  async onModuleInit() {
    await this.$connect();
  }

  // Kad se aplikacija gasi, uredno zatvori konekciju (da ne ostanu "viseće" veze).
  async onModuleDestroy() {
    await this.$disconnect();
  }
}
