import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import type { Response } from "express";
import { AuthService } from "../auth/auth.service";
import { JwtAuthGuard, ZaposlenikZahtjev } from "../auth/jwt-auth.guard";
import { DnevnikService } from "./dnevnik.service";
import { DnevnikPdfService } from "./dnevnik-pdf.service";
import { CreateDnevnikUnosDto } from "./dto/create-dnevnik-unos.dto";
import { UpsertDnevnikZaglavljeDto } from "./dto/upsert-dnevnik-zaglavlje.dto";

/** Dnevnik radova je isključivo firmin koncept - uvijek iza prijave. */
@Controller()
@UseGuards(JwtAuthGuard)
export class DnevnikController {
  constructor(
    private readonly dnevnikService: DnevnikService,
    private readonly dnevnikPdfService: DnevnikPdfService,
    private readonly authService: AuthService,
  ) {}

  // POST .../dnevnik - novi unos. Autora uzimamo iz prijavljenog korisnika
  // (guard je stavio req.zaposlenik); radije ime, a ako ga nema - email.
  @Post("predracuni/:predracunId/dnevnik")
  async create(
    @Param("predracunId") predracunId: string,
    @Body() dto: CreateDnevnikUnosDto,
    @Req() req: ZaposlenikZahtjev,
  ) {
    const zaposlenik = await this.authService.nadjiPoId(req.zaposlenik!.id);
    return this.dnevnikService.create(predracunId, dto, zaposlenik?.ime ?? req.zaposlenik!.email);
  }

  // GET .../dnevnik - svi unosi projekta.
  @Get("predracuni/:predracunId/dnevnik")
  findAllZaPredracun(@Param("predracunId") predracunId: string) {
    return this.dnevnikService.findAllZaPredracun(predracunId);
  }

  // GET .../dnevnik/zaglavlje - naslovne stranice (podaci o gradilištu). Može null.
  @Get("predracuni/:predracunId/dnevnik/zaglavlje")
  getZaglavlje(@Param("predracunId") predracunId: string) {
    return this.dnevnikService.getZaglavlje(predracunId);
  }

  // PUT .../dnevnik/zaglavlje - upis/izmjena zaglavlja dnevnika.
  @Put("predracuni/:predracunId/dnevnik/zaglavlje")
  upsertZaglavlje(
    @Param("predracunId") predracunId: string,
    @Body() dto: UpsertDnevnikZaglavljeDto,
  ) {
    return this.dnevnikService.upsertZaglavlje(predracunId, dto);
  }

  // GET .../dnevnik/export/pdf - dnevnik u izgledu zvaničnog obrasca (download).
  @Get("predracuni/:predracunId/dnevnik/export/pdf")
  async exportPdf(@Param("predracunId") predracunId: string, @Res() res: Response) {
    const { predracun, zaglavlje, unosi } = await this.dnevnikService.getPodatkeZaPdf(predracunId);
    const pdf = await this.dnevnikPdfService.generisiPdf(predracun, zaglavlje, unosi);
    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="dnevnik-${predracun.broj}.pdf"`,
    });
    res.send(pdf);
  }

  // DELETE /dnevnik/:id - obriši (samo posljednji unos).
  @Delete("dnevnik/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param("id") id: string) {
    await this.dnevnikService.remove(id);
  }
}
