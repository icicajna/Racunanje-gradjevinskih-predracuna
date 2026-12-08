import { Module } from "@nestjs/common";
import { PredracuniModule } from "../predracuni/predracuni.module";
import { DnevnikController } from "./dnevnik.controller";
import { DnevnikService } from "./dnevnik.service";

@Module({
  imports: [PredracuniModule],
  controllers: [DnevnikController],
  providers: [DnevnikService],
})
export class DnevnikModule {}
