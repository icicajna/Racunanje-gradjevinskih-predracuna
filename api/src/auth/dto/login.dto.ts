import { IsEmail, IsString, MinLength } from "class-validator";

export class LoginDto {
  @IsEmail({}, { message: "Unesite ispravnu email adresu." })
  email!: string;

  @IsString()
  @MinLength(6, { message: "Lozinka mora imati najmanje 6 karaktera." })
  lozinka!: string;
}
