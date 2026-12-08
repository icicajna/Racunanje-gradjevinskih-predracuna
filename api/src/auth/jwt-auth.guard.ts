import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { Request } from "express";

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

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<ZaposlenikZahtjev>();
    const token = req.cookies?.token;
    if (!token) {
      throw new UnauthorizedException("Niste prijavljeni.");
    }
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string; email: string }>(token);
      req.zaposlenik = { id: payload.sub, email: payload.email };
      return true;
    } catch {
      throw new UnauthorizedException("Sesija je istekla - prijavite se ponovo.");
    }
  }
}
