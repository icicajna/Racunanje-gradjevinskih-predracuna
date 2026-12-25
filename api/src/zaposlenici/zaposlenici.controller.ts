import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { AuthService } from "../auth/auth.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CreateZaposlenikDto } from "./dto/create-zaposlenik.dto";

/** Jednostavno dodavanje kolega - bez javne registracije, samo za prijavljene zaposlenike. */
@Controller("zaposlenici")
@UseGuards(JwtAuthGuard)
export class ZaposleniciController {
  constructor(private readonly authService: AuthService) {}

  // GET /zaposlenici - lista svih zaposlenika firme.
  @Get()
  findAll() {
    return this.authService.listaZaposlenika();
  }

  // POST /zaposlenici - dodaj kolegu (admin mu da početnu lozinku, koju on
  // kasnije mijenja u Profilu). Logika je u AuthService.kreirajZaposlenika.
  @Post()
  create(@Body() dto: CreateZaposlenikDto) {
    return this.authService.kreirajZaposlenika(dto.email, dto.lozinka, dto.ime);
  }
}
