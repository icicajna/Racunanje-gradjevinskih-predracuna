import { Module } from "@nestjs/common";
import { ClanciController } from "./clanci.controller";
import { ClanciService } from "./clanci.service";

@Module({
  controllers: [ClanciController],
  providers: [ClanciService],
})
export class ClanciModule {}
