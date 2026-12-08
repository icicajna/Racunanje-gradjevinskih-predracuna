import { Controller, Get, Param, Query } from "@nestjs/common";
import { NormativiService } from "./normativi.service";

@Controller()
export class NormativiController {
  constructor(private readonly normativiService: NormativiService) {}

  @Get("normativi/search")
  search(@Query("q") q: string) {
    return this.normativiService.search(q);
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
