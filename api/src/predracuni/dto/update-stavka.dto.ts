import { IsNumberString, IsOptional } from "class-validator";

// Izmjena postojeće stavke: mijenja se količina i (samo za ručne) jedinična cijena.
export class UpdateStavkaDto {
  @IsOptional()
  @IsNumberString()
  kolicina?: string;

  /** Samo za ručne stavke - jedinična cijena se mijenja direktno. */
  @IsOptional()
  @IsNumberString()
  jedinicnaCijena?: string;
}
