import { Body, Controller, Get, Param, Patch, Post, Res, UseGuards } from "@nestjs/common";
import type { Response } from "express";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RacuniService } from "./racuni.service";
import { RacunPdfExportService } from "./racun-pdf-export.service";
import { CreateRacunDto } from "./dto/create-racun.dto";
import { UpdateRacunDto } from "./dto/update-racun.dto";

/** Računi su isključivo firmin koncept (fiskalni dokument) - uvijek iza prijave. */
@Controller()
@UseGuards(JwtAuthGuard)
export class RacuniController {
  constructor(
    private readonly racuniService: RacuniService,
    private readonly pdfExportService: RacunPdfExportService,
  ) {}

  // POST /situacije/:situacijaId/racuni - izdaj račun za situaciju.
  @Post("situacije/:situacijaId/racuni")
  create(@Param("situacijaId") situacijaId: string, @Body() dto: CreateRacunDto) {
    return this.racuniService.create(situacijaId, dto);
  }

  // GET /predracuni/:predracunId/racuni - svi računi projekta.
  @Get("predracuni/:predracunId/racuni")
  findAllZaPredracun(@Param("predracunId") predracunId: string) {
    return this.racuniService.findAllZaPredracun(predracunId);
  }

  // GET /racuni/:id - jedan račun.
  @Get("racuni/:id")
  findOne(@Param("id") id: string) {
    return this.racuniService.findOne(id);
  }

  // PATCH /racuni/:id - izmjena (npr. označi plaćeno).
  @Patch("racuni/:id")
  update(@Param("id") id: string, @Body() dto: UpdateRacunDto) {
    return this.racuniService.update(id, dto);
  }

  // GET /racuni/:id/export/pdf - preuzmi PDF računa.
  @Get("racuni/:id/export/pdf")
  async exportPdf(@Param("id") id: string, @Res() res: Response) {
    const racun = await this.racuniService.getRawForExport(id);
    const pdf = await this.pdfExportService.generisiPdf(racun);
    const naziv = `Racun-${racun.broj}.pdf`;
    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${naziv}"`,
    });
    res.send(pdf);
  }
}
