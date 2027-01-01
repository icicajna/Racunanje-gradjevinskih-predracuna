import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Res, UseGuards } from "@nestjs/common";
import type { Response } from "express";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { SituacijeService } from "./situacije.service";
import { SituacijaPdfExportService } from "./situacija-pdf-export.service";
import { CreateSituacijaDto } from "./dto/create-situacija.dto";

/** Situacije su isključivo firmin koncept (ugovor sa klijentom) - uvijek iza prijave. */
@Controller()
@UseGuards(JwtAuthGuard)
export class SituacijeController {
  constructor(
    private readonly situacijeService: SituacijeService,
    private readonly pdfExportService: SituacijaPdfExportService,
  ) {}

  // POST /predracuni/:predracunId/situacije - napravi novu situaciju za predračun.
  @Post("predracuni/:predracunId/situacije")
  create(@Param("predracunId") predracunId: string, @Body() dto: CreateSituacijaDto) {
    return this.situacijeService.create(predracunId, dto);
  }

  // GET .../situacije - sve situacije jednog predračuna.
  @Get("predracuni/:predracunId/situacije")
  findAllZaPredracun(@Param("predracunId") predracunId: string) {
    return this.situacijeService.findAllZaPredracun(predracunId);
  }

  // GET /situacije/:id - jedna situacija sa stavkama i iznosima.
  @Get("situacije/:id")
  findOne(@Param("id") id: string) {
    return this.situacijeService.findOne(id);
  }

  // DELETE /situacije/:id - obriši (samo posljednju). HttpCode 204 = uspjeh bez tijela.
  @Delete("situacije/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param("id") id: string) {
    await this.situacijeService.remove(id);
  }

  // GET /situacije/:id/export/pdf - preuzmi PDF situacije (zvanični obrazac).
  @Get("situacije/:id/export/pdf")
  async exportPdf(@Param("id") id: string, @Res() res: Response) {
    const podaci = await this.situacijeService.getPodaciZaPdf(id);
    const pdf = await this.pdfExportService.generisiPdf(podaci);
    const naziv = `Situacija-${podaci.situacija.broj}-${podaci.situacija.predracun.broj}.pdf`;
    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${naziv}"`,
    });
    res.send(pdf);
  }
}
