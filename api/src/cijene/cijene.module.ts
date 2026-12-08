import { Module } from "@nestjs/common";
import { NormativiModule } from "../normativi/normativi.module";
import { PredracuniModule } from "../predracuni/predracuni.module";
import { CijeneController } from "./cijene.controller";
import { CijeneImportService } from "./cijene-import.service";
import { CijeneExportService } from "./cijene-export.service";

@Module({
  imports: [NormativiModule, PredracuniModule],
  controllers: [CijeneController],
  providers: [CijeneImportService, CijeneExportService],
})
export class CijeneModule {}
