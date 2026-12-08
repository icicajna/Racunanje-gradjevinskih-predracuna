import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { ClanciService } from "./clanci.service";
import { CreateClanakDto } from "./dto/create-clanak.dto";
import { UpdateClanakDto } from "./dto/update-clanak.dto";

@Controller("clanci")
export class ClanciController {
  constructor(private readonly clanciService: ClanciService) {}

  @Get()
  findAll() {
    return this.clanciService.findAllObjavljeni();
  }

  @Get("svi")
  @UseGuards(JwtAuthGuard)
  findAllZaUredjivanje() {
    return this.clanciService.findAllZaUredjivanje();
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.clanciService.findOneObjavljen(id);
  }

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
