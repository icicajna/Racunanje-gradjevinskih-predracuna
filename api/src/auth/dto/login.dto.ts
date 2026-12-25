import { IsEmail, IsString, MinLength } from "class-validator";

// DTO (Data Transfer Object) opisuje oblik podataka koji stižu u zahtjevu.
// Dekoratori (@IsEmail, @MinLength...) su pravila validacije: globalni
// ValidationPipe (u main.ts) ih automatski provjeri i, ako nešto ne valja,
// odbije zahtjev s porukom definisanom ovdje - prije nego kod uopšte krene.
export class LoginDto {
  @IsEmail({}, { message: "Unesite ispravnu email adresu." })
  email!: string;

  @IsString()
  @MinLength(6, { message: "Lozinka mora imati najmanje 6 karaktera." })
  lozinka!: string;
}
