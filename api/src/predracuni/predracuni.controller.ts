import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import type { StatusPredracuna } from "@prisma/client";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { PredracuniService } from "./predracuni.service";
import { CreatePredracunDto } from "./dto/create-predracun.dto";
import { UpdatePredracunDto } from "./dto/update-predracun.dto";
import { CreateStavkaDto } from "./dto/create-stavka.dto";
import { UpdateStavkaDto } from "./dto/update-stavka.dto";
import { ReorderStavkeDto } from "./dto/reorder-stavke.dto";

/** Firmini predračuni - isključivo za prijavljene zaposlenike (javni su u JavniPredracuniController). */
@Controller("predracuni")
@UseGuards(JwtAuthGuard)
export class PredracuniController {
  constructor(private readonly predracuniService: PredracuniService) {}

  @Post()
  create(@Body() dto: CreatePredracunDto) {
    return this.predracuniService.create(dto);
  }

  @Get()
  findAll(@Query("status") status?: StatusPredracuna) {
    return this.predracuniService.findAll(status);
  }

  @Get("najnoviji")
  findLatest() {
    return this.predracuniService.findLatest();
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.predracuniService.findOne(id);
  }

  @Patch(":id")
  update(@Param("id") id: string, @Body() dto: UpdatePredracunDto) {
    return this.predracuniService.update(id, dto);
  }

  @Patch(":id/izdaj")
  izdaj(@Param("id") id: string) {
    return this.predracuniService.izdaj(id);
  }

  @Patch(":id/vrati-u-izradu")
  vratiUIzradu(@Param("id") id: string) {
    return this.predracuniService.vratiUIzradu(id);
  }

  @Post(":id/stavke")
  addStavka(@Param("id") id: string, @Body() dto: CreateStavkaDto) {
    return this.predracuniService.addStavka(id, dto);
  }

  @Patch(":id/stavke/reorder")
  reorderStavke(@Param("id") id: string, @Body() dto: ReorderStavkeDto) {
    return this.predracuniService.reorderStavke(id, dto);
  }

  @Patch(":id/stavke/:stavkaId")
  updateStavka(
    @Param("id") id: string,
    @Param("stavkaId") stavkaId: string,
    @Body() dto: UpdateStavkaDto,
  ) {
    return this.predracuniService.updateStavka(id, stavkaId, dto);
  }

  @Delete(":id/stavke/:stavkaId")
  removeStavka(@Param("id") id: string, @Param("stavkaId") stavkaId: string) {
    return this.predracuniService.removeStavka(id, stavkaId);
  }
}
