import { Module } from "@nestjs/common";
import { NORMATIVI_SOURCE } from "./normativi-source.interface";
import { LocalNormativiSource } from "./local-normativi.source";
import { NormativiService } from "./normativi.service";
import { NormativiController } from "./normativi.controller";

/**
 * Jedino mjesto gdje se bira implementacija NormativiSource.
 * Za spajanje postojeće baze (SQL Server/MySQL) napraviti
 * ExternalNormativiSource i zamijeniti klasu u useClass ispod -
 * ostatak aplikacije se ne mijenja. Vidi README.
 */
@Module({
  controllers: [NormativiController],
  providers: [
    { provide: NORMATIVI_SOURCE, useClass: LocalNormativiSource },
    NormativiService,
  ],
  exports: [NormativiService, NORMATIVI_SOURCE],
})
export class NormativiModule {}
