import { IsInt, IsISO8601, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";

// Podaci za jedan unos (dnevnu stranicu) građevinskog dnevnika. Jedino je
// opisRadova obavezan; ostala polja zvaničnog obrasca su opciona. Temperature su
// brojevi (mogu biti negativne); tekstualna polja imaju maksimalne dužine.
export class CreateDnevnikUnosDto {
  @IsOptional()
  @IsISO8601()
  datum?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  vremenskiUslovi?: string;

  // Temperatura zraka (°C) - dozvoljeno -60..60 s jednom decimalom.
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(-60)
  @Max(60)
  temperaturaZraka?: number;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  vodostaj?: string;

  // Temperatura gradiva/betona (°C).
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(-60)
  @Max(300)
  temperaturaGradiva?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000)
  brojRadnika?: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  radnaSnaga?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  mehanizacija?: string;

  @IsString()
  @MaxLength(5000)
  opisRadova!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  materijalIsporucen?: string;

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  upisNadzora?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  napomena?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  potpisVoditelj?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  potpisNadzor?: string;
}
