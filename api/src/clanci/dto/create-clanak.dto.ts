import { IsBoolean, IsOptional, IsString, MaxLength } from "class-validator";

// Podaci za novi članak. naslov, kategorija i sadrzaj su obavezni; objavljen je
// opcion (podrazumijevano se članak pravi neobjavljen, pa se kasnije objavi).
export class CreateClanakDto {
  @IsString()
  @MaxLength(200)
  naslov!: string;

  @IsString()
  @MaxLength(100)
  kategorija!: string;

  @IsString()
  sadrzaj!: string;

  @IsOptional()
  @IsBoolean()
  objavljen?: boolean;
}
