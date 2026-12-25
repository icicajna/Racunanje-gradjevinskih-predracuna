import { Module } from "@nestjs/common";
import { NormativiModule } from "../normativi/normativi.module";
import { ObracunModule } from "../obracun/obracun.module";
import { PredracuniService } from "./predracuni.service";
import { PredracuniController } from "./predracuni.controller";

/**
 * Modul predračuna - srce aplikacije. Povezuje kontroler (HTTP rute) i servis
 * (logika rada s bazom). Uvozi NormativiModule (da iz šifarnika dohvati podatke
 * o poziciji) i ObracunModule (da izračuna cijenu stavke). `exports` dijeli
 * PredracuniService s drugim modulima (Export i Javni ga koriste).
 */
@Module({
  imports: [NormativiModule, ObracunModule],
  controllers: [PredracuniController],
  providers: [PredracuniService],
  exports: [PredracuniService],
})
export class PredracuniModule {}
