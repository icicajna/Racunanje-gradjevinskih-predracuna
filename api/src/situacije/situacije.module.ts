import { Module } from "@nestjs/common";
import { PredracuniModule } from "../predracuni/predracuni.module";
import { ObracunModule } from "../obracun/obracun.module";
import { SituacijeController } from "./situacije.controller";
import { SituacijeService } from "./situacije.service";
import { SituacijaPdfExportService } from "./situacija-pdf-export.service";

/**
 * Modul za građevinske situacije - obračun stvarno izvedenih količina radova
 * po predračunu (privremene i okončana situacija). Uvozi PredracuniModule
 * (stavke iz kojih se crpi) i ObracunModule (ista formula cijene).
 */
@Module({
  imports: [PredracuniModule, ObracunModule],
  controllers: [SituacijeController],
  providers: [SituacijeService, SituacijaPdfExportService],
})
export class SituacijeModule {}
