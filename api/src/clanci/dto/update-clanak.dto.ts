import { IsBoolean, IsOptional, IsString, MaxLength } from "class-validator";

// Izmjena članka - sva polja opciona (šalje se samo ono što se mijenja,
// npr. samo objavljen:true da se članak objavi).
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
