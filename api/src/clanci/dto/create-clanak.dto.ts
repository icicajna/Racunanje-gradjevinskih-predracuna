import { IsBoolean, IsOptional, IsString, MaxLength } from "class-validator";

export class CreateClanakDto {
  @IsString()
  @MaxLength(200)
  naslov!: string;

  @IsString()
  @MaxLength(100)
  kategorija!: string;

  @IsString()
  sadrzaj!: string;

  @IsOptional()
  @IsBoolean()
  objavljen?: boolean;
}
