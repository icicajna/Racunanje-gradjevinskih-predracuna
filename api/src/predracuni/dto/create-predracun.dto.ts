import { IsISO8601, IsOptional, IsString, MaxLength } from "class-validator";

// Podaci za kreiranje predračuna - sva polja su opciona (predračun može
// krenuti prazan, pa se zaglavlje popuni kasnije). @IsISO8601 traži datum u
// standardnom formatu (npr. "2026-03-05").
export class CreatePredracunDto {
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
}
