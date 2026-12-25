import { Module } from "@nestjs/common";
import { PredracuniModule } from "../predracuni/predracuni.module";
import { ExportModule } from "../export/export.module";
import { JavniPredracuniController } from "./javni-predracuni.controller";

/**
 * Javni modul - rute za "pojedince" koji koriste alat bez prijave.
 * Nema svoj servis: koristi isti PredracuniService i izvoze kao i firma, ali
 * kroz svoj kontroler nameće limit od 20 stavki (paywall). Zato uvozi
 * PredracuniModule i ExportModule, a sam ne izvozi ništa.
 */
@Module({
  imports: [PredracuniModule, ExportModule],
  controllers: [JavniPredracuniController],
})
export class JavniModule {}
