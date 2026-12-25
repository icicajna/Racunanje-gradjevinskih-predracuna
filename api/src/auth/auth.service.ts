import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";

// "Čisti" oblik zaposlenika koji smijemo slati frontendu - BEZ lozinkaHash polja.
// Hash lozinke nikad ne izlazi iz servera.
export interface ZaposlenikDto {
  id: string;
  email: string;
  ime: string;
}

// Koliko "rundi" bcrypt koristi pri heširanju lozinke. Veći broj = sporije i
// sigurnije; 10 je uobičajen, dobar balans.
const BCRYPT_RUNDI = 10;

/**
 * Servis za autentikaciju: prijava, kreiranje zaposlenika, promjena lozinke.
 * Lozinke se nikad ne čuvaju kao čist tekst - uvijek kao bcrypt hash.
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService, // pristup tabeli zaposlenika
    private readonly jwt: JwtService, // kreiranje/provjera JWT tokena
  ) {}

  /**
   * Provjeri email+lozinku i, ako su ispravni, izdaj JWT token.
   * Namjerno vraćamo istu poruku i kad email ne postoji i kad je lozinka pogrešna,
   * da napadač ne može saznati koji emailovi postoje u sistemu.
   */
  async prijava(email: string, lozinka: string): Promise<{ token: string; zaposlenik: ZaposlenikDto }> {
    const zaposlenik = await this.prisma.zaposlenik.findUnique({ where: { email } });
    if (!zaposlenik) {
      throw new UnauthorizedException("Neispravan email ili lozinka.");
    }
    // bcrypt.compare provjerava unesenu lozinku protiv sačuvanog hasha.
    const ispravna = await bcrypt.compare(lozinka, zaposlenik.lozinkaHash);
    if (!ispravna) {
      throw new UnauthorizedException("Neispravan email ili lozinka.");
    }
    // Token nosi id (sub) i email; iz njega guard kasnije zna ko je prijavljen.
    const token = await this.jwt.signAsync({ sub: zaposlenik.id, email: zaposlenik.email });
    return { token, zaposlenik: this.mapZaposlenik(zaposlenik) };
  }

  /**
   * Kreira novog zaposlenika firme. U našem modelu ovo radi admin (nema javne
   * registracije) - zaposleniku se da početna lozinka koju on kasnije mijenja.
   */
  async kreirajZaposlenika(email: string, lozinka: string, ime: string): Promise<ZaposlenikDto> {
    const postojeci = await this.prisma.zaposlenik.findUnique({ where: { email } });
    if (postojeci) {
      throw new ConflictException("Zaposlenik sa ovim email-om već postoji.");
    }
    // Lozinku odmah heširaj - u bazu ide samo hash, nikad čist tekst.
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
    // 1) Potvrdi identitet: mora znati trenutnu lozinku.
    const ispravna = await bcrypt.compare(staraLozinka, zaposlenik.lozinkaHash);
    if (!ispravna) {
      throw new UnauthorizedException("Trenutna lozinka nije ispravna.");
    }
    // 2) Nova lozinka ne smije biti ista kao trenutna.
    const istaKaoStara = await bcrypt.compare(novaLozinka, zaposlenik.lozinkaHash);
    if (istaKaoStara) {
      throw new BadRequestException("Nova lozinka mora biti različita od trenutne.");
    }
    // 3) Heširaj novu i upiši u bazu.
    const lozinkaHash = await bcrypt.hash(novaLozinka, BCRYPT_RUNDI);
    await this.prisma.zaposlenik.update({ where: { id }, data: { lozinkaHash } });
  }

  /** Lista svih zaposlenika (za admin pregled), poredani po datumu kreiranja. */
  async listaZaposlenika(): Promise<ZaposlenikDto[]> {
    const zaposlenici = await this.prisma.zaposlenik.findMany({ orderBy: { createdAt: "asc" } });
    return zaposlenici.map((z) => this.mapZaposlenik(z));
  }

  /** Dohvati jednog zaposlenika po id-u (koristi ruta /auth/ja za "ko sam ja"). */
  async nadjiPoId(id: string): Promise<ZaposlenikDto | null> {
    const zaposlenik = await this.prisma.zaposlenik.findUnique({ where: { id } });
    return zaposlenik ? this.mapZaposlenik(zaposlenik) : null;
  }

  // Pretvori zapis iz baze u "čisti" DTO - izbaci lozinkaHash i sve ostalo
  // što frontend ne treba da vidi.
  private mapZaposlenik(z: { id: string; email: string; ime: string }): ZaposlenikDto {
    return { id: z.id, email: z.email, ime: z.ime };
  }
}
