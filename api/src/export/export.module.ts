import { Module } from "@nestjs/common";
import { PredracuniModule } from "../predracuni/predracuni.module";
import { ExportController } from "./export.controller";
import { PdfExportService } from "./pdf-export.service";
import { ExcelExportService } from "./excel-export.service";

@Module({
  imports: [PredracuniModule],
  controllers: [ExportController],
  providers: [PdfExportService, ExcelExportService],
  exports: [PdfExportService, ExcelExportService],
})
export class ExportModule {}
