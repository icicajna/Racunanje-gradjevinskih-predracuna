import { Module } from "@nestjs/common";
import { ObracunService } from "./obracun.service";

/**
 * Modul s čistom matematikom obračuna cijene (bez baze i HTTP-a). Izvozi
 * ObracunService da ga koriste predračuni, situacije i računi - pa je formula
 * cijene na jednom mjestu i svuda ista.
 */
@Module({
  providers: [ObracunService],
  exports: [ObracunService],
})
export class ObracunModule {}
