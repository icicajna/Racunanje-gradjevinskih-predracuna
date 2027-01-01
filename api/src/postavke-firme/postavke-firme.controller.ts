import { Body, Controller, Get, Put, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { PostavkeFirmeService } from "./postavke-firme.service";
import { UpsertPostavkeFirmeDto } from "./dto/upsert-postavke-firme.dto";

// Postavke firme su isključivo firmin (prijavljeni) koncept - uvijek iza prijave.
@Controller("postavke-firme")
@UseGuards(JwtAuthGuard)
export class PostavkeFirmeController {
  constructor(private readonly service: PostavkeFirmeService) {}

  // GET /postavke-firme - trenutne postavke (ili null ako još nisu unesene).
  @Get()
  get() {
    return this.service.get();
  }

  // PUT /postavke-firme - kreiraj/ažuriraj postavke.
  @Put()
  upsert(@Body() dto: UpsertPostavkeFirmeDto) {
    return this.service.upsert(dto);
  }
}
