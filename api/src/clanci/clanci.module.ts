import { Module } from "@nestjs/common";
import { ClanciController } from "./clanci.controller";
import { ClanciService } from "./clanci.service";

/**
 * Modul za informativne članke/tekstove u aplikaciji (npr. uputstva, novosti).
 */
@Module({
  controllers: [ClanciController],
  providers: [ClanciService],
})
export class ClanciModule {}
