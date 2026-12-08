import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import type { Response } from "express";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { NormativiService } from "../normativi/normativi.service";
import { PredracuniService } from "../predracuni/predracuni.service";
import { CijeneImportService } from "./cijene-import.service";
import { CijeneExportService } from "./cijene-export.service";
import { UpdateCijenaDto } from "./dto/update-cijena.dto";

@Controller("resursi")
export class CijeneController {
  constructor(
    private readonly normativiService: NormativiService,
    private readonly predracuniService: PredracuniService,
    private readonly cijeneImportService: CijeneImportService,
    private readonly cijeneExportService: CijeneExportService,
  ) {}

  @Patch(":id/cijena")
  @UseGuards(JwtAuthGuard)
  async updateCijena(@Param("id") id: string, @Body() dto: UpdateCijenaDto) {
    const resurs = await this.normativiService.updateResursCijena(id, dto.cijena, dto.izvorCijene);
    const { azuriranoStavki, azuriranoPredracuna } = await this.predracuniService.preracunajStavkeZaResurse([
      id,
    ]);
    return { resurs, azuriranoStavki, azuriranoPredracuna };
  }

  @Get("izvoz")
  async izvoz(@Res() res: Response) {
    const resursi = await this.normativiService.listResursi();
    const buffer = await this.cijeneExportService.generisiCjenovnik(resursi);
    res.set({
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="cjenovnik.xlsx"',
    });
    res.send(buffer);
  }

  @Post("uvoz")
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor("fajl"))
  async uvoz(@UploadedFile() fajl: Express.Multer.File) {
    if (!fajl) {
      throw new BadRequestException("Fajl sa cjenovnikom nije priložen.");
    }

    const jeCsv = /\.csv$/i.test(fajl.originalname) || fajl.mimetype === "text/csv";
    const redovi = jeCsv
      ? this.cijeneImportService.parsirajCsv(fajl.buffer.toString("utf-8"))
      : await this.cijeneImportService.parsirajXlsx(fajl.buffer);

    if (redovi.length === 0) {
      throw new BadRequestException(
        'Fajl nije prepoznat ili ne sadrži redove - provjerite da li postoji kolona "Šifra".',
      );
    }

    const sviResursi = await this.normativiService.listResursi();
    const poznatiPoSifri = new Map(sviResursi.map((r) => [r.sifra, r.id]));

    const { validni, nepoznateSifre, greske } = this.cijeneImportService.validirajRedove(
      redovi,
      poznatiPoSifri,
    );

    for (const red of validni) {
      await this.normativiService.updateResursCijena(red.resursId, red.cijena, red.izvor);
    }

    const { azuriranoStavki, azuriranoPredracuna } = await this.predracuniService.preracunajStavkeZaResurse(
      validni.map((v) => v.resursId),
    );

    return {
      azurirano: validni.length,
      nepoznateSifre,
      greske,
      azuriranoStavki,
      azuriranoPredracuna,
    };
  }
}
