import { Controller, Get, Param, Query } from "@nestjs/common";
import { NormativiService } from "./normativi.service";

// Rute šifarnika. Nema @UseGuards - ovo su JAVNE rute (i pojedinci bez prijave
// pretražuju normative). @Query("q") čita ?q=... iz URL-a, @Param(":sifra") iz putanje.
@Controller()
export class NormativiController {
  constructor(private readonly normativiService: NormativiService) {}

  // GET /normativi/search?q=...&vrsta=&poglavlje=&grupe= - pretraga za combobox.
  // Opcioni vrsta/poglavlje/grupe suze pretragu na granu hijerarhije.
  @Get("normativi/search")
  search(
    @Query("q") q: string,
    @Query("vrsta") vrsta?: string,
    @Query("poglavlje") poglavlje?: string,
    @Query("grupe") grupe?: string,
  ) {
    return this.normativiService.search(q, { vrsta, poglavlje, grupe });
  }

  // --- Hijerarhijski pregled (drill-down) ---------------------------------
  // Korisnik "kopa" kroz 4 nivoa: vrste -> poglavlja -> grupe -> operacije,
  // umjesto da pretražuje 20.000+ pozicija odjednom.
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

  // GET /normativi/:sifra - jedan normativ sa svim stavkama. Mora biti ISPOD
  // ruta "normativi/stablo/..." i "normativi/search" da ih :sifra ne "proguta".
  @Get("normativi/:sifra")
  getBySifra(@Param("sifra") sifra: string) {
    return this.normativiService.getBySifra(sifra);
  }

  // GET /resursi - svi resursi s cijenama.
  @Get("resursi")
  listResursi() {
    return this.normativiService.listResursi();
  }
}
