import { IsEmail, IsString, MaxLength, MinLength } from "class-validator";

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
