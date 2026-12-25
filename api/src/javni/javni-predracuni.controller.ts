import { Body, Controller, Delete, Get, Param, Patch, Post, Res } from "@nestjs/common";
import type { Response } from "express";
import { JAVNI_MAX_STAVKI, PredracuniService } from "../predracuni/predracuni.service";
import { PdfExportService } from "../export/pdf-export.service";
import { ExcelExportService } from "../export/excel-export.service";
import { CreatePredracunDto } from "../predracuni/dto/create-predracun.dto";
import { CreateStavkaDto } from "../predracuni/dto/create-stavka.dto";
import { UpdateStavkaDto } from "../predracuni/dto/update-stavka.dto";
import { ReorderStavkeDto } from "../predracuni/dto/reorder-stavke.dto";
import { UpdateJavniPredracunDto } from "./dto/update-javni-predracun.dto";

/**
 * Javne rute (bez prijave) za samostalnu izradu predračuna radi poređenja
 * cijena - npr. neko ko gradi kuću. Ponovo koristi PredracuniService (ista
 * računica, isti PDF/Excel izvoz), ali namjerno bez situacija, izdavanja i
 * avansa/garancije - to su koncepti ugovora firme sa klijentom. Svaka ruta
 * prvo provjeri `ensureJavni` da neko ne bi preko ove rute pipnuo firmin
 * predračun.
 */
@Controller("javni/predracuni")
export class JavniPredracuniController {
  constructor(
    private readonly predracuniService: PredracuniService,
    private readonly pdfExportService: PdfExportService,
    private readonly excelExportService: ExcelExportService,
  ) {}

  // Drugi argument true = napravi JAVNI predračun (prefiks "IZR", posebna numeracija).
  @Post()
  create(@Body() dto: CreatePredracunDto) {
    return this.predracuniService.create(dto, true);
  }

  // Obrazac u svakoj ruti: prvo dohvati predračun, pa ensureJavni (da nije firmin),
  // tek onda radi posao. Tako javne rute nikad ne mogu dirati firmine podatke.
  @Get(":id")
  async findOne(@Param("id") id: string) {
    const predracun = await this.predracuniService.ensureExists(id);
    this.predracuniService.ensureJavni(predracun);
    return this.predracuniService.findOne(id);
  }

  @Patch(":id")
  async update(@Param("id") id: string, @Body() dto: UpdateJavniPredracunDto) {
    const predracun = await this.predracuniService.ensureExists(id);
    this.predracuniService.ensureJavni(predracun);
    return this.predracuniService.update(id, dto);
  }

  // Ključna razlika od firmine rute: prosljeđujemo JAVNI_MAX_STAVKI, pa servis
  // vraća 402 kad se pređe 20 pozicija (frontend tad prikaže poziv na pretplatu).
  @Post(":id/stavke")
  async addStavka(@Param("id") id: string, @Body() dto: CreateStavkaDto) {
    const predracun = await this.predracuniService.ensureExists(id);
    this.predracuniService.ensureJavni(predracun);
    return this.predracuniService.addStavka(id, dto, JAVNI_MAX_STAVKI);
  }

  @Patch(":id/stavke/reorder")
  async reorderStavke(@Param("id") id: string, @Body() dto: ReorderStavkeDto) {
    const predracun = await this.predracuniService.ensureExists(id);
    this.predracuniService.ensureJavni(predracun);
    return this.predracuniService.reorderStavke(id, dto);
  }

  @Patch(":id/stavke/:stavkaId")
  async updateStavka(
    @Param("id") id: string,
    @Param("stavkaId") stavkaId: string,
    @Body() dto: UpdateStavkaDto,
  ) {
    const predracun = await this.predracuniService.ensureExists(id);
    this.predracuniService.ensureJavni(predracun);
    return this.predracuniService.updateStavka(id, stavkaId, dto);
  }

  @Delete(":id/stavke/:stavkaId")
  async removeStavka(@Param("id") id: string, @Param("stavkaId") stavkaId: string) {
    const predracun = await this.predracuniService.ensureExists(id);
    this.predracuniService.ensureJavni(predracun);
    return this.predracuniService.removeStavka(id, stavkaId);
  }

  // Preuzimanje PDF-a: @Res() res znači da sami pišemo odgovor (binarni fajl),
  // zato ručno postavljamo Content-Type i Content-Disposition (ime fajla za download).
  @Get(":id/export/pdf")
  async exportPdf(@Param("id") id: string, @Res() res: Response) {
    const predracun = await this.predracuniService.ensureExists(id);
    this.predracuniService.ensureJavni(predracun);
    const dto = await this.predracuniService.findOne(id);
    const pdf = await this.pdfExportService.generisiPdf(dto);
    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${dto.broj}.pdf"`,
    });
    res.send(pdf);
  }

  @Get(":id/export/excel")
  async exportExcel(@Param("id") id: string, @Res() res: Response) {
    const predracun = await this.predracuniService.ensureExists(id);
    this.predracuniService.ensureJavni(predracun);
    const dto = await this.predracuniService.findOne(id);
    const excel = await this.excelExportService.generisiExcel(dto);
    res.set({
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${dto.broj}.xlsx"`,
    });
    res.send(excel);
  }
}
