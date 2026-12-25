import { Type } from "class-transformer";
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsISO8601,
  IsNumberString,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from "class-validator";

// Jedan red situacije: koja stavka predračuna i koliko je izvedeno OVAJ put.
class StavkaSituacijeDto {
  @IsString()
  stavkaPredracunaId!: string;

  @IsNumberString()
  izvedenoOvajPut!: string;
}

// Podaci za novu situaciju. @IsIn dozvoljava samo dvije vrijednosti tipa.
// periodOd/Do i napomena su opcioni; stavke su obavezne (bar jedna).
export class CreateSituacijaDto {
  @IsIn(["PRIVREMENA", "OKONCANA"])
  tip!: "PRIVREMENA" | "OKONCANA";

  @IsOptional()
  @IsISO8601()
  periodOd?: string;

  @IsOptional()
  @IsISO8601()
  periodDo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  napomena?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => StavkaSituacijeDto)
  stavke!: StavkaSituacijeDto[];
}
