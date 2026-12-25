import { Injectable } from "@nestjs/common";
import ExcelJS from "exceljs";

export interface RedCjenovnika {
  sifra: string;
  cijena: string;
  izvor?: string;
}

export interface ValidanRedCjenovnika {
  sifra: string;
  resursId: string;
  cijena: string;
  izvor?: string;
}

export interface GreskaReda {
  red: number;
  poruka: string;
}

export interface ValidacijaRezultat {
  validni: ValidanRedCjenovnika[];
  nepoznateSifre: string[];
  greske: GreskaReda[];
}

// Dozvoljeni nazivi kolona u uvezenom fajlu (mala slova). Korisnik ne mora imati
// tačno "šifra" - prepoznajemo i "sifra" bez kvačice itd. Tako je uvoz tolerantan.
const ALIJASI_KOLONA: Record<string, string[]> = {
  sifra: ["šifra", "sifra"],
  cijena: ["cijena"],
  izvor: ["izvor", "izvor cijene"],
};

/**
 * Parsiranje i validacija uvezenog cjenovnika (.xlsx/.csv). Parsiranje fajla
 * (ExcelJS/CSV) je odvojeno od čiste validacione logike (`validirajRedove`)
 * radi testabilnosti.
 */
@Injectable()
export class CijeneImportService {
  // Učitaj .xlsx iz bafera i izvuci redove iz prvog radnog lista.
  async parsirajXlsx(buffer: Buffer): Promise<RedCjenovnika[]> {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer);
    const sheet = workbook.worksheets[0];
    if (!sheet) return [];
    return this.izvuciRedoveIzRadnogLista(sheet);
  }

  // Nađi red zaglavlja (u prvih 10 redova - fajl može imati naslov iznad tabele),
  // zapamti koja je kolona šifra/cijena/izvor, pa od sljedećeg reda čitaj podatke.
  izvuciRedoveIzRadnogLista(sheet: ExcelJS.Worksheet): RedCjenovnika[] {
    let headerRowIdx = -1;
    let kolone: Record<string, number> = {};

    for (let i = 1; i <= Math.min(sheet.rowCount, 10); i++) {
      const row = sheet.getRow(i);
      const kandidat = this.pronadjiKolone(row);
      if (kandidat.sifra !== undefined) {
        headerRowIdx = i;
        kolone = kandidat;
        break;
      }
    }
    if (headerRowIdx === -1) return []; // nema prepoznatljivog zaglavlja -> prazno

    const redovi: RedCjenovnika[] = [];
    for (let i = headerRowIdx + 1; i <= sheet.rowCount; i++) {
      const row = sheet.getRow(i);
      const sifra = this.celijaUString(row.getCell(kolone.sifra));
      if (!sifra) continue;
      const cijena = this.celijaUString(row.getCell(kolone.cijena ?? -1)) ?? "";
      const izvor = kolone.izvor !== undefined ? this.celijaUString(row.getCell(kolone.izvor)) : undefined;
      redovi.push({ sifra, cijena, izvor: izvor || undefined });
    }
    return redovi;
  }

  // Parsiraj CSV tekst. Podržava i ";" i "," kao razdjelnik (Excel u našim
  // regijama često sprema CSV sa ";"). Prvi red je zaglavlje s nazivima kolona.
  parsirajCsv(tekst: string): RedCjenovnika[] {
    const linije = tekst.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (linije.length === 0) return [];

    const delimiter = linije[0].includes(";") ? ";" : ",";
    const podijeli = (linija: string) => linija.split(delimiter).map((c) => c.trim().replace(/^"|"$/g, ""));

    const header = podijeli(linije[0]).map((h) => h.toLowerCase());
    const indeksKolone = (alijasi: string[]) => header.findIndex((h) => alijasi.includes(h));
    const idxSifra = indeksKolone(ALIJASI_KOLONA.sifra);
    const idxCijena = indeksKolone(ALIJASI_KOLONA.cijena);
    const idxIzvor = indeksKolone(ALIJASI_KOLONA.izvor);
    if (idxSifra === -1) return [];

    const redovi: RedCjenovnika[] = [];
    for (let i = 1; i < linije.length; i++) {
      const celije = podijeli(linije[i]);
      const sifra = celije[idxSifra]?.trim();
      if (!sifra) continue;
      redovi.push({
        sifra,
        cijena: idxCijena !== -1 ? (celije[idxCijena]?.trim() ?? "") : "",
        izvor: idxIzvor !== -1 ? celije[idxIzvor]?.trim() || undefined : undefined,
      });
    }
    return redovi;
  }

  /** Čista validaciona logika - bez pristupa fajlu ili bazi. */
  validirajRedove(redovi: RedCjenovnika[], poznatiResursiPoSifri: Map<string, string>): ValidacijaRezultat {
    const validni: ValidanRedCjenovnika[] = [];
    const nepoznateSifreSet = new Set<string>();
    const greske: GreskaReda[] = [];

    redovi.forEach((red, idx) => {
      const brojReda = idx + 2; // +1 za header red, +1 za 1-baziranje -> broj reda kao u Excelu
      const sifra = red.sifra?.trim();
      if (!sifra) {
        greske.push({ red: brojReda, poruka: "Nedostaje šifra resursa." });
        return;
      }
      // Šifra mora postojati među našim resursima; inače je "nepoznata" (ne greška).
      const resursId = poznatiResursiPoSifri.get(sifra);
      if (!resursId) {
        nepoznateSifreSet.add(sifra);
        return;
      }
      const cijena = this.normalizujCijenu(red.cijena);
      if (cijena === null) {
        greske.push({ red: brojReda, poruka: `Neispravna cijena za šifru "${sifra}": "${red.cijena}".` });
        return;
      }
      validni.push({ sifra, resursId, cijena, izvor: red.izvor?.trim() || undefined });
    });

    return { validni, nepoznateSifre: Array.from(nepoznateSifreSet), greske };
  }

  /** Prihvata "123.45" i bosanski format "1.234,56"; vraća null ako nije validna, pozitivna cijena. */
  normalizujCijenu(sirova: string | undefined): string | null {
    if (!sirova) return null;
    const ociscena = sirova.trim();
    if (!ociscena) return null;

    // Prepoznaj zapis broja i svedi ga na standardni oblik s tačkom (JS format):
    let kandidat: string;
    if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(ociscena)) {
      // bosanski format sa hiljadama: "1.234,56" ili "1.234" -> izbaci tačke, zarez u tačku
      kandidat = ociscena.replace(/\./g, "").replace(",", ".");
    } else if (/^-?\d+,\d+$/.test(ociscena)) {
      // bosanski decimalni zapis bez hiljada: "150,50" -> "150.50"
      kandidat = ociscena.replace(",", ".");
    } else if (/^-?\d+(\.\d+)?$/.test(ociscena)) {
      // standardni zapis: "150" ili "150.50" -> ostaje isti
      kandidat = ociscena;
    } else {
      return null; // ne liči ni na jedan poznat oblik broja
    }

    // Cijena mora biti konačan pozitivan broj; vraćamo je uredno na 2 decimale.
    const broj = Number(kandidat);
    if (!Number.isFinite(broj) || broj <= 0) return null;
    return broj.toFixed(2);
  }

  // Prođi kroz ćelije jednog reda i mapiraj prepoznate nazive kolona na njihove
  // brojeve kolone (npr. {sifra: 1, cijena: 3}).
  private pronadjiKolone(row: ExcelJS.Row): Record<string, number> {
    const kolone: Record<string, number> = {};
    row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
      const vrijednost = this.celijaUString(cell)?.toLowerCase();
      if (!vrijednost) return;
      for (const [kljuc, alijasi] of Object.entries(ALIJASI_KOLONA)) {
        if (alijasi.includes(vrijednost)) {
          kolone[kljuc] = colNumber;
        }
      }
    });
    return kolone;
  }

  // Pretvori vrijednost ćelije u čist string. Excel ćelija zna biti objekat
  // (npr. formula/bogati tekst s poljem "text") - tad uzmemo .text; inače String(v).
  private celijaUString(cell: ExcelJS.Cell | undefined): string | undefined {
    if (!cell || cell.value === null || cell.value === undefined) return undefined;
    const v = cell.value;
    if (typeof v === "object" && "text" in (v as object)) {
      return String((v as { text: unknown }).text).trim();
    }
    return String(v).trim();
  }
}
