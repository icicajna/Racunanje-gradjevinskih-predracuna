import { IsNumberString, IsOptional, IsString, MaxLength } from "class-validator";

// Podaci za izmjenu cijene resursa: nova cijena (kao string-broj radi tačnosti)
// i opcioni izvor cijene (npr. "ponuda dobavljača X", "tržište 03/2026").
export class UpdateCijenaDto {
  @IsNumberString()
  cijena!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  izvorCijene?: string;
}
