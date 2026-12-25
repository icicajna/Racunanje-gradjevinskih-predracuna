import { BadRequestException, Injectable } from "@nestjs/common";
import { NormativiService } from "../normativi/normativi.service";
import { ResursDto } from "../normativi/normativi-source.interface";
import { PredracuniService } from "../predracuni/predracuni.service";
import { CijeneImportService, GreskaReda } from "./cijene-import.service";

// Rezultat izmjene jedne cijene: ažurirani resurs + koliko je stavki/predračuna
// "u izradi" preračunato zbog te promjene (za poruku korisniku).
export interface AzuriranjeCijeneRezultat {
  resurs: ResursDto;
  azuriranoStavki: number;
  azuriranoPredracuna: number;
}

// Izvještaj uvoza cjenovnika: koliko ažurirano, koje šifre nisu prepoznate,
// koje greške po redu, i koliko je stavki/predračuna preračunato.
export interface UvozCjenovnikaRezultat {
  azurirano: number;
  nepoznateSifre: string[];
  greske: GreskaReda[];
  azuriranoStavki: number;
  azuriranoPredracuna: number;
}

/**
 * Aplikaciona logika oko cijena resursa (izmjena jedne cijene i uvoz cjenovnika).
 * Prije je stajala u kontroleru - sad je ovdje, pa kontroler ostaje tanak (samo
 * HTTP). Svaka promjena cijene povlači kaskadno preračunavanje svih pozicija iz
 * normativa u predračunima "u izradi" (PredracuniService.preracunajStavkeZaResurse).
 */
@Injectable()
export class CijeneService {
  constructor(
    private readonly normativiService: NormativiService,
    private readonly predracuniService: PredracuniService,
    private readonly importService: CijeneImportService,
  ) {}

  /**
   * Izmjena cijene jednog resursa + trenutno kaskadno preračunavanje pogođenih
   * predračuna "u izradi".
   */
  async azurirajCijenu(id: string, cijena: string, izvorCijene?: string): Promise<AzuriranjeCijeneRezultat> {
    const resurs = await this.normativiService.updateResursCijena(id, cijena, izvorCijene);
    const { azuriranoStavki, azuriranoPredracuna } =
      await this.predracuniService.preracunajStavkeZaResurse([id]);
    return { resurs, azuriranoStavki, azuriranoPredracuna };
  }

  /**
   * Uvoz cjenovnika iz priloženog fajla (.csv ili .xlsx):
   * 1) parsiraj fajl u redove {sifra, cijena, izvor},
   * 2) mapiraj šifre na postojeće resurse i validiraj (odvoji validne/nepoznate/greške),
   * 3) ATOMSKI upiši sve validne cijene (jedna transakcija iza normativi porta),
   * 4) kaskadno preračunaj pogođene predračune "u izradi",
   * 5) vrati izvještaj korisniku.
   *
   * Napomena o atomskom obuhvatu: upis cijena je jedna transakcija; kaskadno
   * preračunavanje je zasebna (vlastita) transakcija. Namjerno ih ne spajamo u
   * jednu interaktivnu transakciju da ne bismo provlačili transakcioni klijent
   * kroz normativi port i kroz obračun - preračunavanje je determinističko i
   * idempotentno, pa je ovaj redoslijed siguran.
   */
  async uveziCjenovnik(fajl?: Express.Multer.File): Promise<UvozCjenovnikaRezultat> {
    if (!fajl) {
      throw new BadRequestException("Fajl sa cjenovnikom nije priložen.");
    }

    // 1) Prepoznaj format po ekstenziji/mime i parsiraj.
    const jeCsv = /\.csv$/i.test(fajl.originalname) || fajl.mimetype === "text/csv";
    const redovi = jeCsv
      ? this.importService.parsirajCsv(fajl.buffer.toString("utf-8"))
      : await this.importService.parsirajXlsx(fajl.buffer);

    if (redovi.length === 0) {
      throw new BadRequestException(
        'Fajl nije prepoznat ili ne sadrži redove - provjerite da li postoji kolona "Šifra".',
      );
    }

    // 2) Mapiraj šifre na postojeće resurse i validiraj.
    const sviResursi = await this.normativiService.listResursi();
    const poznatiPoSifri = new Map(sviResursi.map((r) => [r.sifra, r.id]));
    const { validni, nepoznateSifre, greske } = this.importService.validirajRedove(redovi, poznatiPoSifri);

    // 3) Atomski upiši sve validne cijene (transakcija je iza porta).
    await this.normativiService.updateResursCijene(
      validni.map((v) => ({ id: v.resursId, cijena: v.cijena, izvorCijene: v.izvor })),
    );

    // 4) Kaskadno preračunaj predračune "u izradi" pogođene ovim cijenama.
    const { azuriranoStavki, azuriranoPredracuna } =
      await this.predracuniService.preracunajStavkeZaResurse(validni.map((v) => v.resursId));

    // 5) Izvještaj korisniku.
    return { azurirano: validni.length, nepoznateSifre, greske, azuriranoStavki, azuriranoPredracuna };
  }
}
