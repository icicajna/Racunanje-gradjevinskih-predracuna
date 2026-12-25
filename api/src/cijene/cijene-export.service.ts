import { Injectable } from "@nestjs/common";
import ExcelJS from "exceljs";
import { ResursDto } from "../normativi/normativi-source.interface";
import { formatirajDatum } from "../common/format.util";

/**
 * Generiše Excel cjenovnik svih resursa (šifra, naziv, tip, JM, cijena, datum,
 * izvor). Namjena: korisnik ga preuzme, izmijeni cijene u Excelu i vrati nazad
 * kroz uvoz. Zato kolone "Šifra" i "Cijena" prate ono što import očekuje.
 */
@Injectable()
export class CijeneExportService {
  async generisiCjenovnik(resursi: ResursDto[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Predračun građevinskih radova";
    workbook.created = new Date();

    // Zamrznut prvi red (zaglavlje) da ostane vidljiv pri skrolanju.
    const sheet = workbook.addWorksheet("Cjenovnik", { views: [{ state: "frozen", ySplit: 1 }] });
    sheet.columns = [
      { header: "Šifra", key: "sifra", width: 16 },
      { header: "Naziv", key: "naziv", width: 42 },
      { header: "Tip", key: "tip", width: 12 },
      { header: "JM", key: "jm", width: 8 },
      { header: "Cijena", key: "cijena", width: 14 },
      { header: "Zadnje ažurirano", key: "azurirano", width: 18 },
      { header: "Izvor", key: "izvor", width: 28 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.eachCell((cell) => {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8ECF5" } };
    });

    // Jedan red po resursu. Cijena ostaje pravi broj (numFmt "0.00").
    for (const r of resursi) {
      const row = sheet.addRow({
        sifra: r.sifra,
        naziv: r.naziv,
        tip: r.tip,
        jm: r.jedinica,
        cijena: Number(r.cijena),
        azurirano: formatirajDatum(r.cijenaAzurirana),
        izvor: r.izvorCijene ?? "",
      });
      row.getCell("cijena").numFmt = "0.00";
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }
}
