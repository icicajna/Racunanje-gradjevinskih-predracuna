import { Injectable } from "@nestjs/common";
import ExcelJS from "exceljs";
import { formatirajDatum } from "../common/format.util";
import { sentenceCase } from "../common/text.util";
import { PredracunResponse } from "../predracuni/predracun-response";

// Excel format brojeva: hiljade s razmakom, 2 decimale i sufiks "KM". Ovdje
// ćelije ostaju PRAVI brojevi (ne tekst) - korisnik u Excelu može dalje računati.
const KM_FORMAT = '#,##0.00 "KM"';

// Pretvori već izračunat novčani string (Decimal, 2 decimale) u broj za Excel
// ĆELIJU. Ovo je SAMO prikaz vrijednosti u ćeliji - nije finansijski proračun
// (nema sabiranja ni množenja); međuzbiri i totali dolaze gotovi iz obračuna.
function uBroj(value: string): number {
  return Number(value);
}

/**
 * Pravi .xlsx datoteku predračuna pomoću exceljs. Struktura: zaglavlje (naziv,
 * broj, objekat, investitor, datum), red s nazivima kolona, pa stavke grupisane
 * po grupama radova (naslov grupe + stavke + međuzbir), i na kraju ukupno/PDV.
 * Vraća Buffer (sirove bajtove) koji kontroler pošalje kao download.
 *
 * VAŽNO (tačnost novca): servis NE računa iznose. Prima već izračunat predračun
 * (PredracunResponse) sa gotovim međuzbirima po grupama i ukupnim iznosima
 * (ObracunService, Decimal). Nema sabiranja novca floatom - iznosi su identični
 * onima u PDF-u, na ekranu i u bazi.
 */
@Injectable()
export class ExcelExportService {
  async generisiExcel(predracun: PredracunResponse): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Predračun građevinskih radova";
    workbook.created = new Date();

    // "frozen" red 7 znači da gornjih 6 redova (zaglavlje + nazivi kolona)
    // ostaju vidljivi pri skrolanju stavki.
    const sheet = workbook.addWorksheet("Predračun", {
      views: [{ state: "frozen", ySplit: 7 }],
    });

    sheet.columns = [
      { header: "Rb", key: "rb", width: 6 },
      { header: "Šifra", key: "sifra", width: 14 },
      { header: "Opis pozicije", key: "opis", width: 46 },
      { header: "JM", key: "jm", width: 8 },
      { header: "Količina", key: "kolicina", width: 12 },
      { header: "Jedinična cijena", key: "jedinicnaCijena", width: 16 },
      { header: "Ukupno", key: "ukupno", width: 16 },
    ];

    sheet.mergeCells("A1:G1");
    sheet.getCell("A1").value = "PREDRAČUN GRAĐEVINSKIH RADOVA";
    sheet.getCell("A1").font = { bold: true, size: 14 };

    sheet.getCell("A2").value = "Broj predračuna:";
    sheet.getCell("B2").value = predracun.broj;
    sheet.getCell("A3").value = "Naziv objekta:";
    sheet.getCell("B3").value = predracun.nazivObjekta || "-";
    sheet.getCell("D3").value = "Investitor:";
    sheet.getCell("E3").value = predracun.investitor || "-";
    sheet.getCell("A4").value = "Datum:";
    sheet.getCell("B4").value = formatirajDatum(predracun.datum);

    ["A2", "A3", "A4", "D3"].forEach((addr) => {
      sheet.getCell(addr).font = { bold: true };
    });

    const headerRow = sheet.getRow(6);
    headerRow.values = ["Rb", "Šifra", "Opis pozicije", "JM", "Količina", "Jedinična cijena", "Ukupno"];
    headerRow.font = { bold: true };
    headerRow.eachCell((cell) => {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8ECF5" } };
      cell.border = { bottom: { style: "thin" } };
    });

    // currentRow prati na koji red trenutno pišemo (raste kako dodajemo redove).
    // Grupe i njihovi međuzbiri dolaze gotovi iz predracun.grupe (isti redoslijed
    // kao u tabeli/PDF-u).
    let currentRow = 7;
    for (const grupa of predracun.grupe) {
      const naslovRow = sheet.getRow(currentRow++);
      naslovRow.getCell(1).value = sentenceCase(grupa.grupaRadova);
      naslovRow.getCell(1).font = { bold: true };
      sheet.mergeCells(`A${naslovRow.number}:G${naslovRow.number}`);
      naslovRow.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8ECF5" } };

      for (const s of grupa.stavke) {
        const row = sheet.getRow(currentRow++);
        row.values = [
          s.rb,
          s.sifra,
          s.opis,
          s.jedinica,
          uBroj(s.kolicina),
          uBroj(s.jedinicnaCijena),
          uBroj(s.ukupno),
        ];
        row.getCell(6).numFmt = KM_FORMAT;
        row.getCell(7).numFmt = KM_FORMAT;
      }

      const meduzbirRow = sheet.getRow(currentRow++);
      meduzbirRow.getCell(3).value = `Međuzbir - ${sentenceCase(grupa.grupaRadova)}`;
      meduzbirRow.getCell(3).font = { bold: true };
      meduzbirRow.getCell(7).value = uBroj(grupa.meduzbir);
      meduzbirRow.getCell(7).numFmt = KM_FORMAT;
      meduzbirRow.getCell(7).font = { bold: true };
    }

    // Jedan prazan red razmaka, pa ukupni iznosi (gotovi iz obračuna).
    currentRow += 1;

    // Mala pomoćna funkcija za jedan "red zbira" (labela lijevo, iznos desno).
    const redZbir = (labela: string, vrijednost: number, bold = false) => {
      const row = sheet.getRow(currentRow++);
      row.getCell(6).value = labela;
      row.getCell(7).value = vrijednost;
      row.getCell(7).numFmt = KM_FORMAT;
      if (bold) {
        row.getCell(6).font = { bold: true };
        row.getCell(7).font = { bold: true };
      }
    };
    redZbir("Ukupno bez PDV-a", uBroj(predracun.totals.ukupnoBezPdv));
    redZbir("PDV 17%", uBroj(predracun.totals.pdv));
    redZbir("UKUPNO SA PDV-om", uBroj(predracun.totals.ukupnoSaPdv), true);

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }
}
