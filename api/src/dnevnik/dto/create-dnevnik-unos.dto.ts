import { IsInt, IsISO8601, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";

export class CreateDnevnikUnosDto {
  @IsOptional()
  @IsISO8601()
  datum?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  vremenskiUslovi?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000)
  brojRadnika?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  mehanizacija?: string;

  @IsString()
  @MaxLength(3000)
  opisRadova!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  materijalIsporucen?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  napomena?: string;
}
