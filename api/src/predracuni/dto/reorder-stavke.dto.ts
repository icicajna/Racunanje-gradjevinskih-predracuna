import { Type } from "class-transformer";
import { ArrayMinSize, IsArray, IsString, ValidateNested } from "class-validator";

class StavkaPoredakDto {
  @IsString()
  id!: string;

  rb!: number;
}

export class ReorderStavkeDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => StavkaPoredakDto)
  stavke!: StavkaPoredakDto[];
}
