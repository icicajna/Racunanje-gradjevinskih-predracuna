import { Module } from "@nestjs/common";
import { PredracuniModule } from "../predracuni/predracuni.module";
import { ExportController } from "./export.controller";
import { PdfExportService } from "./pdf-export.service";
import { ExcelExportService } from "./excel-export.service";

/**
 * Modul za izvoz predračuna u datoteke (PDF i Excel). Uvozi PredracuniModule
 * da dohvati podatke predračuna, a izvozi oba servisa jer ih koristi i Javni
 * modul (pojedinci takođe mogu preuzeti PDF/Excel).
 */
@Module({
  imports: [PredracuniModule],
  controllers: [ExportController],
  providers: [PdfExportService, ExcelExportService],
  exports: [PdfExportService, ExcelExportService],
})
export class ExportModule {}
