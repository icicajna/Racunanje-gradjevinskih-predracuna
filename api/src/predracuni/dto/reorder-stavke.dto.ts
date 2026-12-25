import { Type } from "class-transformer";
import { ArrayMinSize, IsArray, IsString, ValidateNested } from "class-validator";

// Jedna stavka u novom redoslijedu: id stavke + njen novi redni broj (rb).
class StavkaPoredakDto {
  @IsString()
  id!: string;

  rb!: number;
}

// Tijelo zahtjeva za preuređivanje: niz {id, rb}. @ValidateNested + @Type govore
// validatoru da provjeri svaki element niza kao StavkaPoredakDto (inače bi se
// ugniježđeni objekti preskočili). ArrayMinSize(1) - niz ne smije biti prazan.
export class ReorderStavkeDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => StavkaPoredakDto)
  stavke!: StavkaPoredakDto[];
}
