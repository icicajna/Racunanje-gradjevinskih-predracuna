import { Module } from "@nestjs/common";
import { ZaposleniciController } from "./zaposlenici.controller";

/**
 * Modul za upravljanje zaposlenicima firme. Nema poseban servis - sva logika
 * (dodavanje/listanje zaposlenih) stoji u kontroleru, jer je jednostavna.
 */
@Module({
  controllers: [ZaposleniciController],
})
export class ZaposleniciModule {}
