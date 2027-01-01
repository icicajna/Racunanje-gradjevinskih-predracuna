import { Module } from "@nestjs/common";
import { PredracuniModule } from "../predracuni/predracuni.module";
import { ObracunModule } from "../obracun/obracun.module";
import { PostavkeFirmeModule } from "../postavke-firme/postavke-firme.module";
import { SituacijeController } from "./situacije.controller";
import { SituacijeService } from "./situacije.service";
import { SituacijaPdfExportService } from "./situacija-pdf-export.service";

/**
 * Modul za građevinske situacije - obračun stvarno izvedenih količina radova
 * po predračunu (privremene i okončana situacija). Uvozi PredracuniModule
 * (stavke iz kojih se crpi), ObracunModule (ista formula cijene) i
 * PostavkeFirmeModule (podaci izdavača u zaglavlju PDF obrasca).
 */
@Module({
  imports: [PredracuniModule, ObracunModule, PostavkeFirmeModule],
  controllers: [SituacijeController],
  providers: [SituacijeService, SituacijaPdfExportService],
})
export class SituacijeModule {}
