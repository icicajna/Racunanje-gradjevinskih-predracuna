import { Type } from "class-transformer";
import {
  IsArray,
  IsISO8601,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from "class-validator";

// Jedan nadzorni inženjer u listi stručnog nadzora (ime + akt o imenovanju).
// Oba polja opciona - lista je slobodna evidencija za zvanični obrazac.
export class NadzorniInzenjerDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  ime?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  akt?: string;
}

/**
 * Podaci zaglavlja (naslovnih stranica) građevinskog dnevnika. Sve je opciono -
 * korisnik popunjava postepeno. Naziv objekta i investitora NE primamo ovdje (ta
 * polja dolaze s predračuna); ovdje su samo zvanična polja koja predračun nema.
 */
export class UpsertDnevnikZaglavljeDto {
  @IsOptional()
  @IsString()
  @MaxLength(300)
  izvodjacNaziv?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  izvodjacAdresa?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  izvodjacOIB?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  investitorAdresa?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  gradjevinaOpis?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  dozvolaKlasa?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  dozvolaUrbroj?: string;

  @IsOptional()
  @IsISO8601()
  dozvolaDatum?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  odgovornaOsobaIme?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  odgovornaOsobaAkt?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NadzorniInzenjerDto)
  nadzorniInzenjeri?: NadzorniInzenjerDto[];

  @IsOptional()
  @IsString()
  @MaxLength(200)
  glavniNadzorniIme?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  glavniNadzorniAkt?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  nadzorFirmaNaziv?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  nadzorFirmaOIB?: string;

  @IsOptional()
  @IsISO8601()
  prijavaPocetka?: string;

  @IsOptional()
  @IsISO8601()
  pocetakRadova?: string;

  @IsOptional()
  @IsISO8601()
  zavrsetakRadova?: string;
}
