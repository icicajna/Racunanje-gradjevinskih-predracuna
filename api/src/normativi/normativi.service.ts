import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  NORMATIVI_SOURCE,
  NormativDetaljiDto,
  NormativiOpseg,
  NormativiSource,
  NormativSearchRezultatDto,
  ResursDto,
} from "./normativi-source.interface";

/**
 * Servis normativa je tanak sloj iznad "izvora" normativa (NormativiSource).
 * Namjerno ne radi direktno s bazom nego kroz interfejs - tako se izvor podataka
 * (trenutno lokalna Postgres baza) može zamijeniti drugim bez diranja ostatka
 * aplikacije. @Inject(NORMATIVI_SOURCE) ubacuje konkretnu implementaciju koju
 * bira normativi.module.ts.
 */
@Injectable()
export class NormativiService {
  constructor(@Inject(NORMATIVI_SOURCE) private readonly source: NormativiSource) {}

  // Pretraga po šifri/nazivu (?? "" pretvara undefined upit u prazan string).
  // Opcioni `opseg` ograničava pretragu na granu hijerarhije.
  search(query: string, opseg?: NormativiOpseg): Promise<NormativSearchRezultatDto[]> {
    return this.source.searchNormativi(query ?? "", opseg);
  }

  // Drill-down nivo 1: vrste radova (npr. "Zemljani radovi", "Mašinski radovi").
  listVrsteRada() {
    return this.source.listVrsteRada();
  }

  // Nivo 2: poglavlja unutar izabrane vrste rada.
  listPoglavlja(vrsta: string) {
    return this.source.listPoglavlja(vrsta ?? "");
  }

  // Nivo 3: grupe unutar izabranog poglavlja.
  listGrupe(vrsta: string, poglavlje: string) {
    return this.source.listGrupe(vrsta ?? "", poglavlje ?? "");
  }

  // Nivo 4 (listovi): konkretne pozicije/operacije koje se dodaju u predračun.
  listOperacije(vrsta: string, poglavlje: string, grupe: string) {
    return this.source.listOperacije(vrsta ?? "", poglavlje ?? "", grupe ?? "");
  }

  // Jedan normativ sa svim stavkama (resursi + utrošak). 404 ako šifra ne postoji.
  async getBySifra(sifra: string): Promise<NormativDetaljiDto> {
    const normativ = await this.source.getNormativSaStavkama(sifra);
    if (!normativ) {
      throw new NotFoundException(`Normativ sa šifrom "${sifra}" nije pronađen.`);
    }
    return normativ;
  }

  // Svi resursi (materijal/rad/mašine) - za pregled i izmjenu cijena.
  listResursi(): Promise<ResursDto[]> {
    return this.source.listResursi();
  }

  // Izmjena cijene jednog resursa (npr. nova tržišna cijena materijala).
  updateResursCijena(id: string, cijena: string, izvorCijene?: string): Promise<ResursDto> {
    return this.source.updateResursCijena(id, cijena, izvorCijene);
  }

  // Masovna (atomska) izmjena cijena više resursa - koristi uvoz cjenovnika.
  updateResursCijene(
    stavke: { id: string; cijena: string; izvorCijene?: string }[],
  ): Promise<void> {
    return this.source.updateResursCijene(stavke);
  }
}
