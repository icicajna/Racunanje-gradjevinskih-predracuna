import { Module } from "@nestjs/common";
import { NormativiModule } from "../normativi/normativi.module";
import { PredracuniModule } from "../predracuni/predracuni.module";
import { CijeneController } from "./cijene.controller";
import { CijeneService } from "./cijene.service";
import { CijeneImportService } from "./cijene-import.service";
import { CijeneExportService } from "./cijene-export.service";

/**
 * Modul za uvoz i izvoz cjenovnika resursa (cijene materijala, rada, mašina).
 * Uvozi NormativiModule i PredracuniModule jer promjena cijena resursa utiče
 * na obračun pozicija.
 */
@Module({
  imports: [NormativiModule, PredracuniModule],
  controllers: [CijeneController],
  providers: [CijeneService, CijeneImportService, CijeneExportService],
})
export class CijeneModule {}
