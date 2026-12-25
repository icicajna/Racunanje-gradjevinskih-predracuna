import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { Request } from "express";

// Prošireni tip Express zahtjeva: guard na njega "zalijepi" prijavljenog
// zaposlenika (iz tokena) pod req.zaposlenik, pa ga rute mogu pročitati.
export interface ZaposlenikZahtjev extends Request {
  zaposlenik?: { id: string; email: string };
}

/**
 * Štiti rute namijenjene isključivo zaposlenicima firme (predračuni, situacije,
 * izmjena cijena). Čita JWT iz httpOnly cookie-ja "token" (postavlja ga
 * AuthController.prijava) - javne rute (normativi, javni predračuni) ovaj
 * guard uopšte ne koriste.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  // Vraća true (propusti zahtjev) ili baca grešku (blokira). NestJS pozove ovo
  // prije svake rute koja ima @UseGuards(JwtAuthGuard).
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<ZaposlenikZahtjev>();
    const token = req.cookies?.token; // token je u httpOnly kolačiću "token"
    if (!token) {
      throw new UnauthorizedException("Niste prijavljeni.");
    }
    try {
      // Provjeri potpis i rok tokena; ako prođe, izvuci id i email iz njega.
      const payload = await this.jwt.verifyAsync<{ sub: string; email: string }>(token);
      req.zaposlenik = { id: payload.sub, email: payload.email };
      return true;
    } catch {
      // Token nevažeći ili istekao - tjeramo na ponovnu prijavu.
      throw new UnauthorizedException("Sesija je istekla - prijavite se ponovo.");
    }
  }
}
