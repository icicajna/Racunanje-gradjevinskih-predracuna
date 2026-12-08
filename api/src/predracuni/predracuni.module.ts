import { Module } from "@nestjs/common";
import { NormativiModule } from "../normativi/normativi.module";
import { ObracunModule } from "../obracun/obracun.module";
import { PredracuniService } from "./predracuni.service";
import { PredracuniController } from "./predracuni.controller";

@Module({
  imports: [NormativiModule, ObracunModule],
  controllers: [PredracuniController],
  providers: [PredracuniService],
  exports: [PredracuniService],
})
export class PredracuniModule {}
