import { IsISO8601, IsOptional, IsString, MaxLength } from "class-validator";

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
