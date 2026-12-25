import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import type { StatusPredracuna } from "@prisma/client";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { PredracuniService } from "./predracuni.service";
import { CreatePredracunDto } from "./dto/create-predracun.dto";
import { UpdatePredracunDto } from "./dto/update-predracun.dto";
import { CreateStavkaDto } from "./dto/create-stavka.dto";
import { UpdateStavkaDto } from "./dto/update-stavka.dto";
import { ReorderStavkeDto } from "./dto/reorder-stavke.dto";

/**
 * HTTP rute za FIRMINE predračune. @UseGuards(JwtAuthGuard) na cijeloj klasi
 * znači da svaka ruta ovdje traži prijavu. Kontroler samo prima zahtjev i
 * prosljeđuje ga servisu - sva logika je u PredracuniService.
 * (Javne rute, bez prijave i uz limit, su u JavniPredracuniController.)
 */
@Controller("predracuni")
@UseGuards(JwtAuthGuard)
export class PredracuniController {
  constructor(private readonly predracuniService: PredracuniService) {}

  // POST /predracuni - novi (prazan) predračun.
  @Post()
  create(@Body() dto: CreatePredracunDto) {
    return this.predracuniService.create(dto);
  }

  // GET /predracuni?status=... - lista projekata (lagana, bez stavki).
  @Get()
  findAll(@Query("status") status?: StatusPredracuna) {
    return this.predracuniService.findAll(status);
  }

  // GET /predracuni/najnoviji - zadnji uređivan predračun (za auto-otvaranje).
  // Mora biti iznad ":id" rute da ga ":id" ne "proguta" kao id.
  @Get("najnoviji")
  findLatest() {
    return this.predracuniService.findLatest();
  }

  // GET /predracuni/:id - puni predračun sa stavkama i iznosima.
  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.predracuniService.findOne(id);
  }

  // PATCH /predracuni/:id - izmjena zaglavlja (naziv, investitor, koeficijent...).
  @Patch(":id")
  update(@Param("id") id: string, @Body() dto: UpdatePredracunDto) {
    return this.predracuniService.update(id, dto);
  }

  // PATCH /predracuni/:id/izdaj - zaključaj predračun (predat klijentu).
  @Patch(":id/izdaj")
  izdaj(@Param("id") id: string) {
    return this.predracuniService.izdaj(id);
  }

  // PATCH /predracuni/:id/vrati-u-izradu - otključaj za dalje uređivanje.
  @Patch(":id/vrati-u-izradu")
  vratiUIzradu(@Param("id") id: string) {
    return this.predracuniService.vratiUIzradu(id);
  }

  // POST /predracuni/:id/stavke - dodaj poziciju (normativ ili ručnu).
  @Post(":id/stavke")
  addStavka(@Param("id") id: string, @Body() dto: CreateStavkaDto) {
    return this.predracuniService.addStavka(id, dto);
  }

  // PATCH /predracuni/:id/stavke/reorder - novi redoslijed stavki.
  // Iznad ":stavkaId" rute da se "reorder" ne shvati kao id stavke.
  @Patch(":id/stavke/reorder")
  reorderStavke(@Param("id") id: string, @Body() dto: ReorderStavkeDto) {
    return this.predracuniService.reorderStavke(id, dto);
  }

  // PATCH /predracuni/:id/stavke/:stavkaId - izmjena jedne stavke.
  @Patch(":id/stavke/:stavkaId")
  updateStavka(
    @Param("id") id: string,
    @Param("stavkaId") stavkaId: string,
    @Body() dto: UpdateStavkaDto,
  ) {
    return this.predracuniService.updateStavka(id, stavkaId, dto);
  }

  // DELETE /predracuni/:id/stavke/:stavkaId - brisanje stavke.
  @Delete(":id/stavke/:stavkaId")
  removeStavka(@Param("id") id: string, @Param("stavkaId") stavkaId: string) {
    return this.predracuniService.removeStavka(id, stavkaId);
  }
}
