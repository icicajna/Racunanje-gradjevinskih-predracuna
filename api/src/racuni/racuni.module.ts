import { Module } from "@nestjs/common";
import { ObracunModule } from "../obracun/obracun.module";
import { PostavkeFirmeModule } from "../postavke-firme/postavke-firme.module";
import { RacuniController } from "./racuni.controller";
import { RacuniService } from "./racuni.service";
import { RacunPdfExportService } from "./racun-pdf-export.service";

/**
 * Modul za račune (fakture) vezane za situacije. Sadrži i svoj PDF izvoz računa.
 * Uvozi ObracunModule radi iznosa/PDV-a i PostavkeFirmeModule radi podataka
 * izdavača u zaglavlju/podnožju računa.
 */
@Module({
  imports: [ObracunModule, PostavkeFirmeModule],
  controllers: [RacuniController],
  providers: [RacuniService, RacunPdfExportService],
})
export class RacuniModule {}
