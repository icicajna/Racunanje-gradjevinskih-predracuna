import { IsEmail, IsString, MaxLength, MinLength } from "class-validator";

// Podaci za dodavanje zaposlenika: email (jedinstven - služi za prijavu),
// početna lozinka (min 6 znakova) i ime.
export class CreateZaposlenikDto {
  @IsEmail({}, { message: "Unesite ispravnu email adresu." })
  email!: string;

  @IsString()
  @MinLength(6, { message: "Lozinka mora imati najmanje 6 karaktera." })
  lozinka!: string;

  @IsString()
  @MaxLength(100)
  ime!: string;
}
