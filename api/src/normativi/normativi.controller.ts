import { Controller, Get, Param, Query } from "@nestjs/common";
import { NormativiService } from "./normativi.service";

@Controller()
export class NormativiController {
  constructor(private readonly normativiService: NormativiService) {}

  @Get("normativi/search")
  search(@Query("q") q: string) {
    return this.normativiService.search(q);
  }

  // --- Hijerarhijski pregled (drill-down) ---------------------------------
  @Get("normativi/stablo/vrste")
  vrsteRada() {
    return this.normativiService.listVrsteRada();
  }

  @Get("normativi/stablo/poglavlja")
  poglavlja(@Query("vrsta") vrsta: string) {
    return this.normativiService.listPoglavlja(vrsta);
  }

  @Get("normativi/stablo/grupe")
  grupe(@Query("vrsta") vrsta: string, @Query("poglavlje") poglavlje: string) {
    return this.normativiService.listGrupe(vrsta, poglavlje);
  }

  @Get("normativi/stablo/operacije")
  operacije(
    @Query("vrsta") vrsta: string,
    @Query("poglavlje") poglavlje: string,
    @Query("grupe") grupe: string,
  ) {
    return this.normativiService.listOperacije(vrsta, poglavlje, grupe);
  }

  @Get("normativi/:sifra")
  getBySifra(@Param("sifra") sifra: string) {
    return this.normativiService.getBySifra(sifra);
  }

  @Get("resursi")
  listResursi() {
    return this.normativiService.listResursi();
  }
}
