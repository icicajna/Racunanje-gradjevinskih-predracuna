import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Req, UseGuards } from "@nestjs/common";
import { AuthService } from "../auth/auth.service";
import { JwtAuthGuard, ZaposlenikZahtjev } from "../auth/jwt-auth.guard";
import { DnevnikService } from "./dnevnik.service";
import { CreateDnevnikUnosDto } from "./dto/create-dnevnik-unos.dto";

/** Dnevnik radova je isključivo firmin koncept - uvijek iza prijave. */
@Controller()
@UseGuards(JwtAuthGuard)
export class DnevnikController {
  constructor(
    private readonly dnevnikService: DnevnikService,
    private readonly authService: AuthService,
  ) {}

  @Post("predracuni/:predracunId/dnevnik")
  async create(
    @Param("predracunId") predracunId: string,
    @Body() dto: CreateDnevnikUnosDto,
    @Req() req: ZaposlenikZahtjev,
  ) {
    const zaposlenik = await this.authService.nadjiPoId(req.zaposlenik!.id);
    return this.dnevnikService.create(predracunId, dto, zaposlenik?.ime ?? req.zaposlenik!.email);
  }

  @Get("predracuni/:predracunId/dnevnik")
  findAllZaPredracun(@Param("predracunId") predracunId: string) {
    return this.dnevnikService.findAllZaPredracun(predracunId);
  }

  @Delete("dnevnik/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param("id") id: string) {
    await this.dnevnikService.remove(id);
  }
}
