import { IsIn, IsISO8601, IsNumberString, IsOptional, IsString, MaxLength } from "class-validator";

export class UpdateRacunDto {
  @IsOptional()
  @IsIn(["NEPLACEN", "DJELIMICNO_PLACEN", "PLACEN"])
  status?: "NEPLACEN" | "DJELIMICNO_PLACEN" | "PLACEN";

  @IsOptional()
  @IsNumberString()
  placenoIznos?: string;

  @IsOptional()
  @IsISO8601()
  rokPlacanja?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  napomena?: string;
}
