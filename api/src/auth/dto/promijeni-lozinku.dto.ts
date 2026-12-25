import { IsString, MinLength } from "class-validator";

// Podaci za promjenu lozinke. Stara se ne provjerava na dužinu (samo da je
// string) jer se ionako poredi s hashem; nova mora imati bar 6 karaktera.
export class PromijeniLozinkuDto {
  @IsString()
  staraLozinka!: string;

  @IsString()
  @MinLength(6, { message: "Nova lozinka mora imati najmanje 6 karaktera." })
  novaLozinka!: string;
}
