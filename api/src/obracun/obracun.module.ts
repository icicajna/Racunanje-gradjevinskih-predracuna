import { Module } from "@nestjs/common";
import { ObracunService } from "./obracun.service";

@Module({
  providers: [ObracunService],
  exports: [ObracunService],
})
export class ObracunModule {}
