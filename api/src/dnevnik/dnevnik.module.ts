import { Module } from "@nestjs/common";
import { PredracuniModule } from "../predracuni/predracuni.module";
import { DnevnikController } from "./dnevnik.controller";
import { DnevnikService } from "./dnevnik.service";
import { DnevnikPdfService } from "./dnevnik-pdf.service";

/**
 * Modul za građevinski dnevnik - dnevni unosi o radovima na projektu
 * (vezani za predračun, pa uvozi PredracuniModule).
 */
@Module({
  imports: [PredracuniModule],
  controllers: [DnevnikController],
  providers: [DnevnikService, DnevnikPdfService],
})
export class DnevnikModule {}
