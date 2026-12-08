import { Module } from "@nestjs/common";
import { ZaposleniciController } from "./zaposlenici.controller";

@Module({
  controllers: [ZaposleniciController],
})
export class ZaposleniciModule {}
