import { IsNumberString, IsOptional } from "class-validator";

export class UpdateStavkaDto {
  @IsOptional()
  @IsNumberString()
  kolicina?: string;

  /** Samo za ručne stavke - jedinična cijena se mijenja direktno. */
  @IsOptional()
  @IsNumberString()
  jedinicnaCijena?: string;
}
