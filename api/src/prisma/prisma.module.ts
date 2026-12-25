import { Global, Module } from "@nestjs/common";
import { PrismaService } from "./prisma.service";

/**
 * Modul koji svim ostalim modulima daje pristup bazi (PrismaService).
 *
 * @Global() znači da ga ne treba uvoziti u svaki modul posebno - jednom je
 * registrovan i svuda dostupan. `exports` čini PrismaService vidljivim izvan
 * ovog modula (da ga servisi mogu dobiti u konstruktoru).
 */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
