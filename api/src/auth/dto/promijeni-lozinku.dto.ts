import { IsString, MinLength } from "class-validator";

export class PromijeniLozinkuDto {
  @IsString()
  staraLozinka!: string;

  @IsString()
  @MinLength(6, { message: "Nova lozinka mora imati najmanje 6 karaktera." })
  novaLozinka!: string;
}
