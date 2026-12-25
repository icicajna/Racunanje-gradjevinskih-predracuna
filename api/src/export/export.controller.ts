import { Controller, Get, Param, Res, UseGuards } from "@nestjs/common";
import type { Response } from "express";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { PredracuniService } from "../predracuni/predracuni.service";
import { PdfExportService } from "./pdf-export.service";
import { ExcelExportService } from "./excel-export.service";

// Rute za izvoz FIRMINOG predračuna u PDF/Excel. Pod /predracuni i zaštićene
// prijavom (JwtAuthGuard). Javni izvoz je u JavniPredracuniController.
@Controller("predracuni")
@UseGuards(JwtAuthGuard)
export class ExportController {
  constructor(
    private readonly predracuniService: PredracuniService,
    private readonly pdfExportService: PdfExportService,
    private readonly excelExportService: ExcelExportService,
  ) {}

  // GET /predracuni/:id/export/pdf - vrati PDF kao download (attachment).
  @Get(":id/export/pdf")
  async exportPdf(@Param("id") id: string, @Res() res: Response) {
    const predracun = await this.predracuniService.findOne(id);
    const pdf = await this.pdfExportService.generisiPdf(predracun);
    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${predracun.broj}.pdf"`,
    });
    res.send(pdf);
  }

  // GET /predracuni/:id/export/excel - vrati .xlsx kao download.
  @Get(":id/export/excel")
  async exportExcel(@Param("id") id: string, @Res() res: Response) {
    const predracun = await this.predracuniService.findOne(id);
    const excel = await this.excelExportService.generisiExcel(predracun);
    res.set({
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${predracun.broj}.xlsx"`,
    });
    res.send(excel);
  }
}
