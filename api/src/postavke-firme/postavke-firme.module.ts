import { Module } from "@nestjs/common";
import { PostavkeFirmeController } from "./postavke-firme.controller";
import { PostavkeFirmeService } from "./postavke-firme.service";

// Postavke firme (izdavača) - podaci za zaglavlje/podnožje računa. Servis se
// izvozi da ga može koristiti PDF izvoz računa (RacuniModule).
@Module({
  controllers: [PostavkeFirmeController],
  providers: [PostavkeFirmeService],
  exports: [PostavkeFirmeService],
})
export class PostavkeFirmeModule {}
