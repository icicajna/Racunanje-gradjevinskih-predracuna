import {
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
import { CijeneService } from "./cijene.service";
import { CijeneExportService } from "./cijene-export.service";
import { UpdateCijenaDto } from "./dto/update-cijena.dto";

// Rute za cijene resursa pod /resursi: izmjena pojedinačne cijene, izvoz
// cjenovnika u Excel i uvoz cjenovnika iz CSV/XLSX. Izmjena i uvoz traže prijavu;
// izvoz je ostavljen javnim (samo čita podatke). Kontroler je tanak: sva
// aplikaciona logika (izmjena + kaskada, uvoz) je u CijeneService.
@Controller("resursi")
export class CijeneController {
  constructor(
    private readonly normativiService: NormativiService,
    private readonly cijeneService: CijeneService,
    private readonly cijeneExportService: CijeneExportService,
  ) {}

  // PATCH /resursi/:id/cijena - promijeni cijenu jednog resursa; servis odmah
  // kaskadno preračuna sve stavke predračuna "u izradi" koje taj resurs koriste
  // i vrati koliko ih je pogođeno (za poruku korisniku).
  @Patch(":id/cijena")
  @UseGuards(JwtAuthGuard)
  updateCijena(@Param("id") id: string, @Body() dto: UpdateCijenaDto) {
    return this.cijeneService.azurirajCijenu(id, dto.cijena, dto.izvorCijene);
  }

  // GET /resursi/izvoz - preuzmi trenutni cjenovnik kao .xlsx (za ručno uređivanje).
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

  // POST /resursi/uvoz - učitaj cjenovnik iz priloženog fajla (polje "fajl").
  // FileInterceptor hvata upload; fajl stiže u memoriji kao Buffer. Sva obrada
  // (parsiranje, validacija, atomski upis, kaskada) je u servisu.
  @Post("uvoz")
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor("fajl"))
  uvoz(@UploadedFile() fajl: Express.Multer.File) {
    return this.cijeneService.uveziCjenovnik(fajl);
  }
}
