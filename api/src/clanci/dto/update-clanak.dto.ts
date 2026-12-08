import { IsBoolean, IsOptional, IsString, MaxLength } from "class-validator";

export class UpdateClanakDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  naslov?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  kategorija?: string;

  @IsOptional()
  @IsString()
  sadrzaj?: string;

  @IsOptional()
  @IsBoolean()
  objavljen?: boolean;
}
