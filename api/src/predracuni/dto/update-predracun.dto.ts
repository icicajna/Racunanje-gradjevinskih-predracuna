import { IsISO8601, IsNumberString, IsOptional, IsString, MaxLength } from "class-validator";

// Izmjena zaglavlja predračuna. Sve je opciono - šalje se samo ono što se mijenja.
// Brojevi (koeficijent, procenti) su @IsNumberString: dolaze kao string radi
// tačnosti (Decimal u bazi), a validator provjerava da je string zaista broj.
export class UpdatePredracunDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  nazivObjekta?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  investitor?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  investitorAdresa?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  investitorId?: string;

  @IsOptional()
  @IsISO8601()
  datum?: string;

  @IsOptional()
  @IsNumberString()
  koeficijent?: string;

  @IsOptional()
  @IsNumberString()
  avansProcenat?: string;

  @IsOptional()
  @IsNumberString()
  garancijaProcenat?: string;
}
