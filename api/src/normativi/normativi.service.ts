import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  NORMATIVI_SOURCE,
  NormativDetaljiDto,
  NormativiSource,
  NormativSearchRezultatDto,
  ResursDto,
} from "./normativi-source.interface";

@Injectable()
export class NormativiService {
  constructor(@Inject(NORMATIVI_SOURCE) private readonly source: NormativiSource) {}

  search(query: string): Promise<NormativSearchRezultatDto[]> {
    return this.source.searchNormativi(query ?? "");
  }

  async getBySifra(sifra: string): Promise<NormativDetaljiDto> {
    const normativ = await this.source.getNormativSaStavkama(sifra);
    if (!normativ) {
      throw new NotFoundException(`Normativ sa šifrom "${sifra}" nije pronađen.`);
    }
    return normativ;
  }

  listResursi(): Promise<ResursDto[]> {
    return this.source.listResursi();
  }

  updateResursCijena(id: string, cijena: string, izvorCijene?: string): Promise<ResursDto> {
    return this.source.updateResursCijena(id, cijena, izvorCijene);
  }
}
