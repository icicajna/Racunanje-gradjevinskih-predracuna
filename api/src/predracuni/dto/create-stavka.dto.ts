import { IsBoolean, IsNumberString, IsOptional, IsString, MaxLength, ValidateIf } from "class-validator";

// Podaci za dodavanje stavke. Postoje dvije vrste stavki i @ValidateIf pravi
// uslovnu validaciju: ako je NORMATIVNA, obavezna je samo normativSifra; ako je
// RUČNA (rucnaStavka=true), obavezni su opis, jedinica, grupaRadova i jed. cijena.
export class CreateStavkaDto {
  @IsOptional()
  @IsBoolean()
  rucnaStavka?: boolean;

  /** Šifra normativa - obavezna kada rucnaStavka nije true. */
  @ValidateIf((dto: CreateStavkaDto) => !dto.rucnaStavka)
  @IsString()
  normativSifra?: string;

  @IsNumberString()
  kolicina!: string;

  /** Polja ispod su obavezna samo za ručne stavke. */
  @ValidateIf((dto: CreateStavkaDto) => !!dto.rucnaStavka)
  @IsString()
  @MaxLength(300)
  opis?: string;

  @ValidateIf((dto: CreateStavkaDto) => !!dto.rucnaStavka)
  @IsString()
  @MaxLength(20)
  jedinica?: string;

  @ValidateIf((dto: CreateStavkaDto) => !!dto.rucnaStavka)
  @IsString()
  @MaxLength(100)
  grupaRadova?: string;

  @ValidateIf((dto: CreateStavkaDto) => !!dto.rucnaStavka)
  @IsNumberString()
  jedinicnaCijena?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  sifra?: string;
}
