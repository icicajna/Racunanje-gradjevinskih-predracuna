import { IsOptional, IsString, MaxLength } from "class-validator";

// Postavke firme (izdavača). Sva polja su opciona - korisnik popuni ono što ima.
// Tekstualna polja s razumnim ograničenjem dužine; "podnožje" je duže (više redova).
export class UpsertPostavkeFirmeDto {
  @IsOptional() @IsString() @MaxLength(200) naziv?: string;
  @IsOptional() @IsString() @MaxLength(200) djelatnost?: string;
  @IsOptional() @IsString() @MaxLength(200) adresa?: string;
  @IsOptional() @IsString() @MaxLength(120) postanskiGrad?: string;
  @IsOptional() @IsString() @MaxLength(60) telefon?: string;
  @IsOptional() @IsString() @MaxLength(60) fax?: string;
  @IsOptional() @IsString() @MaxLength(60) mobitel?: string;
  @IsOptional() @IsString() @MaxLength(120) email?: string;
  @IsOptional() @IsString() @MaxLength(120) web?: string;
  @IsOptional() @IsString() @MaxLength(200) ziroRacun?: string;
  @IsOptional() @IsString() @MaxLength(60) idBroj?: string;
  @IsOptional() @IsString() @MaxLength(60) pdvBroj?: string;
  @IsOptional() @IsString() @MaxLength(120) sastavioZadano?: string;
  @IsOptional() @IsString() @MaxLength(1000) podnozje?: string;
}
