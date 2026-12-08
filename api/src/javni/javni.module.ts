import { Module } from "@nestjs/common";
import { PredracuniModule } from "../predracuni/predracuni.module";
import { ExportModule } from "../export/export.module";
import { JavniPredracuniController } from "./javni-predracuni.controller";

@Module({
  imports: [PredracuniModule, ExportModule],
  controllers: [JavniPredracuniController],
})
export class JavniModule {}
