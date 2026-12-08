import { IsNumberString, IsOptional, IsString, MaxLength } from "class-validator";

export class UpdateCijenaDto {
  @IsNumberString()
  cijena!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  izvorCijene?: string;
}
