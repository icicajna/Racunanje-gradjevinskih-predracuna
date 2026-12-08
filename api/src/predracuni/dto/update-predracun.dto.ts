import { IsISO8601, IsNumberString, IsOptional, IsString, MaxLength } from "class-validator";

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
