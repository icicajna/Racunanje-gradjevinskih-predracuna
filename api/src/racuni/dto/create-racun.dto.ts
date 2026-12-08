import { IsISO8601, IsOptional, IsString, MaxLength } from "class-validator";

export class CreateRacunDto {
  @IsOptional()
  @IsISO8601()
  rokPlacanja?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  napomena?: string;
}
