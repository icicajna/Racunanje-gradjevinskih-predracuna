import { Body, Controller, Get, Post, Req, Res, UnauthorizedException, UseGuards } from "@nestjs/common";
import type { Response } from "express";
import { AuthService } from "./auth.service";
import { JwtAuthGuard, ZaposlenikZahtjev } from "./jwt-auth.guard";
import { LoginDto } from "./dto/login.dto";
import { PromijeniLozinkuDto } from "./dto/promijeni-lozinku.dto";

// Ime kolačića u kojem živi JWT token prijave.
const COOKIE_IME = "token";
// Koliko kolačić (prijava) traje prije nego istekne - 7 dana.
const COOKIE_TRAJANJE_MS = 7 * 24 * 60 * 60 * 1000; // 7 dana

/**
 * U produkciji su web (Vercel) i API (Render) na različitim domenima, pa kolačić
 * mora biti SameSite=None + Secure da bi ga preglednik slao uz cross-site zahtjeve.
 * Lokalno (http://localhost) koristimo Lax jer None zahtijeva HTTPS.
 */
const PRODUKCIJA = process.env.NODE_ENV === "production";
const COOKIE_OPCIJE = {
  httpOnly: true,
  sameSite: PRODUKCIJA ? ("none" as const) : ("lax" as const),
  secure: PRODUKCIJA,
  path: "/",
};

// Kontroler = sloj koji definiše HTTP rute. Ovdje su sve rute pod /auth.
@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // POST /auth/prijava - provjeri podatke i, ako su ispravni, postavi token u
  // httpOnly kolačić. passthrough:true znači da i dalje vraćamo JSON (zaposlenika).
  @Post("prijava")
  async prijava(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const { token, zaposlenik } = await this.authService.prijava(dto.email, dto.lozinka);
    res.cookie(COOKIE_IME, token, { ...COOKIE_OPCIJE, maxAge: COOKIE_TRAJANJE_MS });
    return zaposlenik; // frontend dobije ime/email, a token je u kolačiću (nevidljiv JS-u)
  }

  // POST /auth/odjava - obriši kolačić s tokenom. Iste opcije kao pri postavljanju
  // su obavezne da bi brisanje stvarno uklonilo kolačić.
  @Post("odjava")
  odjava(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(COOKIE_IME, COOKIE_OPCIJE);
    return { poruka: "Odjavljeni ste." };
  }

  // POST /auth/promijeni-lozinku - samo za prijavljene (guard). Guard je već
  // iz tokena postavio req.zaposlenik, pa znamo čiju lozinku mijenjamo.
  @Post("promijeni-lozinku")
  @UseGuards(JwtAuthGuard)
  async promijeniLozinku(@Req() req: ZaposlenikZahtjev, @Body() dto: PromijeniLozinkuDto) {
    await this.authService.promijeniLozinku(req.zaposlenik!.id, dto.staraLozinka, dto.novaLozinka);
    return { poruka: "Lozinka je uspješno promijenjena." };
  }

  // GET /auth/ja - "ko sam ja?". Frontend ovo zove pri pokretanju da provjeri
  // je li korisnik još prijavljen i da dobije njegove podatke.
  @Get("ja")
  @UseGuards(JwtAuthGuard)
  async ja(@Req() req: ZaposlenikZahtjev) {
    const zaposlenik = await this.authService.nadjiPoId(req.zaposlenik!.id);
    if (!zaposlenik) {
      throw new UnauthorizedException("Nalog više ne postoji.");
    }
    return zaposlenik;
  }
}
