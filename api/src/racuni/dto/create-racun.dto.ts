import { IsISO8601, IsOptional, IsString, MaxLength } from "class-validator";

// Podaci pri izdavanju računa: samo rok plaćanja i napomena su opcioni - iznos
// se ne unosi ovdje, nego se preuzima iz situacije (polje "za isplatu").
export class CreateRacunDto {
  @IsOptional()
  @IsISO8601()
  rokPlacanja?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  napomena?: string;
}
