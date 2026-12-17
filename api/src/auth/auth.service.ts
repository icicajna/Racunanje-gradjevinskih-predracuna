import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";

export interface ZaposlenikDto {
  id: string;
  email: string;
  ime: string;
}

const BCRYPT_RUNDI = 10;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async prijava(email: string, lozinka: string): Promise<{ token: string; zaposlenik: ZaposlenikDto }> {
    const zaposlenik = await this.prisma.zaposlenik.findUnique({ where: { email } });
    if (!zaposlenik) {
      throw new UnauthorizedException("Neispravan email ili lozinka.");
    }
    const ispravna = await bcrypt.compare(lozinka, zaposlenik.lozinkaHash);
    if (!ispravna) {
      throw new UnauthorizedException("Neispravan email ili lozinka.");
    }
    const token = await this.jwt.signAsync({ sub: zaposlenik.id, email: zaposlenik.email });
    return { token, zaposlenik: this.mapZaposlenik(zaposlenik) };
  }

  async kreirajZaposlenika(email: string, lozinka: string, ime: string): Promise<ZaposlenikDto> {
    const postojeci = await this.prisma.zaposlenik.findUnique({ where: { email } });
    if (postojeci) {
      throw new ConflictException("Zaposlenik sa ovim email-om već postoji.");
    }
    const lozinkaHash = await bcrypt.hash(lozinka, BCRYPT_RUNDI);
    const zaposlenik = await this.prisma.zaposlenik.create({ data: { email, lozinkaHash, ime } });
    return this.mapZaposlenik(zaposlenik);
  }

  /**
   * Zaposlenik sam mijenja svoju lozinku - firma mu je dala početnu, a on je
   * može promijeniti kad god želi. Traži se trenutna lozinka radi potvrde identiteta.
   */
  async promijeniLozinku(id: string, staraLozinka: string, novaLozinka: string): Promise<void> {
    const zaposlenik = await this.prisma.zaposlenik.findUnique({ where: { id } });
    if (!zaposlenik) {
      throw new UnauthorizedException("Nalog više ne postoji.");
    }
    const ispravna = await bcrypt.compare(staraLozinka, zaposlenik.lozinkaHash);
    if (!ispravna) {
      throw new UnauthorizedException("Trenutna lozinka nije ispravna.");
    }
    const istaKaoStara = await bcrypt.compare(novaLozinka, zaposlenik.lozinkaHash);
    if (istaKaoStara) {
      throw new BadRequestException("Nova lozinka mora biti različita od trenutne.");
    }
    const lozinkaHash = await bcrypt.hash(novaLozinka, BCRYPT_RUNDI);
    await this.prisma.zaposlenik.update({ where: { id }, data: { lozinkaHash } });
  }

  async listaZaposlenika(): Promise<ZaposlenikDto[]> {
    const zaposlenici = await this.prisma.zaposlenik.findMany({ orderBy: { createdAt: "asc" } });
    return zaposlenici.map((z) => this.mapZaposlenik(z));
  }

  async nadjiPoId(id: string): Promise<ZaposlenikDto | null> {
    const zaposlenik = await this.prisma.zaposlenik.findUnique({ where: { id } });
    return zaposlenik ? this.mapZaposlenik(zaposlenik) : null;
  }

  private mapZaposlenik(z: { id: string; email: string; ime: string }): ZaposlenikDto {
    return { id: z.id, email: z.email, ime: z.ime };
  }
}
