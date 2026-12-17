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

  listVrsteRada() {
    return this.source.listVrsteRada();
  }

  listPoglavlja(vrsta: string) {
    return this.source.listPoglavlja(vrsta ?? "");
  }

  listGrupe(vrsta: string, poglavlje: string) {
    return this.source.listGrupe(vrsta ?? "", poglavlje ?? "");
  }

  listOperacije(vrsta: string, poglavlje: string, grupe: string) {
    return this.source.listOperacije(vrsta ?? "", poglavlje ?? "", grupe ?? "");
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
