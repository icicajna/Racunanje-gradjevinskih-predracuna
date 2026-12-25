import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { ClanciService } from "./clanci.service";
import { CreateClanakDto } from "./dto/create-clanak.dto";
import { UpdateClanakDto } from "./dto/update-clanak.dto";

// Rute za članke. GET lista i pojedinačni članak su JAVNI (bez guarda), ali
// vraćaju samo objavljene. Rute za uređivanje (svi, create, update, delete)
// imaju @UseGuards(JwtAuthGuard) pojedinačno - dostupne samo zaposlenicima.
@Controller("clanci")
export class ClanciController {
  constructor(private readonly clanciService: ClanciService) {}

  // GET /clanci - javna lista objavljenih članaka.
  @Get()
  findAll() {
    return this.clanciService.findAllObjavljeni();
  }

  // GET /clanci/svi - svi članci (i neobjavljeni), samo za zaposlenike.
  // Iznad ":id" rute da se "svi" ne shvati kao id članka.
  @Get("svi")
  @UseGuards(JwtAuthGuard)
  findAllZaUredjivanje() {
    return this.clanciService.findAllZaUredjivanje();
  }

  // GET /clanci/:id - jedan objavljen članak (javno).
  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.clanciService.findOneObjavljen(id);
  }

  // POST /clanci - novi članak (zaposlenik).
  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Body() dto: CreateClanakDto) {
    return this.clanciService.create(dto);
  }

  @Patch(":id")
  @UseGuards(JwtAuthGuard)
  update(@Param("id") id: string, @Body() dto: UpdateClanakDto) {
    return this.clanciService.update(id, dto);
  }

  @Delete(":id")
  @UseGuards(JwtAuthGuard)
  remove(@Param("id") id: string) {
    return this.clanciService.remove(id);
  }
}
