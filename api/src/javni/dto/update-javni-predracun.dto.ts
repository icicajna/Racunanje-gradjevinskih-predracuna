import { IsISO8601, IsNumberString, IsOptional, IsString, MaxLength } from "class-validator";

/**
 * Namjerno uži od UpdatePredracunDto - javni predračun nema avans/garanciju
 * (to su uslovi ugovora firme sa klijentom, ne primjenjivi na samostalnu procjenu).
 */
export class UpdateJavniPredracunDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  nazivObjekta?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  investitor?: string;

  @IsOptional()
  @IsISO8601()
  datum?: string;

  @IsOptional()
  @IsNumberString()
  koeficijent?: string;
}
