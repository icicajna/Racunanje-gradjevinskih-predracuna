import { Injectable } from "@nestjs/common";
import ExcelJS from "exceljs";
import { Predracun, StavkaPredracuna } from "@prisma/client";
import { formatirajDatum } from "../common/format.util";

type PredracunSaStavkama = Predracun & { stavke: StavkaPredracuna[] };

const KM_FORMAT = '#,##0.00 "KM"';

@Injectable()
export class ExcelExportService {
  async generisiExcel(predracun: PredracunSaStavkama): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Predračun građevinskih radova";
    workbook.created = new Date();

    const sheet = workbook.addWorksheet("Predračun", {
      views: [{ state: "frozen", ySplit: 8 }],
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

    sheet.mergeCells("A2:G2");
    sheet.getCell("A2").value =
      "DEMO normativi - podaci u ovom predračunu zasnovani su na probnim normativima koje treba provjeriti prije stvarne upotrebe.";
    sheet.getCell("A2").font = { italic: true, size: 9, color: { argb: "FF92400E" } };

    sheet.getCell("A3").value = "Broj predračuna:";
    sheet.getCell("B3").value = predracun.broj;
    sheet.getCell("A4").value = "Naziv objekta:";
    sheet.getCell("B4").value = predracun.nazivObjekta || "-";
    sheet.getCell("D4").value = "Investitor:";
    sheet.getCell("E4").value = predracun.investitor || "-";
    sheet.getCell("A5").value = "Datum:";
    sheet.getCell("B5").value = formatirajDatum(predracun.datum);

    ["A3", "A4", "A5", "D4"].forEach((addr) => {
      sheet.getCell(addr).font = { bold: true };
    });

    const headerRow = sheet.getRow(7);
    headerRow.values = ["Rb", "Šifra", "Opis pozicije", "JM", "Količina", "Jedinična cijena", "Ukupno"];
    headerRow.font = { bold: true };
    headerRow.eachCell((cell) => {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8ECF5" } };
      cell.border = { bottom: { style: "thin" } };
    });

    let currentRow = 8;
    const grupe = new Map<string, StavkaPredracuna[]>();
    for (const s of predracun.stavke.sort((a, b) => a.rb - b.rb)) {
      const lista = grupe.get(s.grupaRadova) ?? [];
      lista.push(s);
      grupe.set(s.grupaRadova, lista);
    }

    let ukupnoBezPdv = 0;
    for (const [naziv, stavke] of grupe.entries()) {
      const naslovRow = sheet.getRow(currentRow++);
      naslovRow.getCell(1).value = naziv;
      naslovRow.getCell(1).font = { bold: true };
      sheet.mergeCells(`A${naslovRow.number}:G${naslovRow.number}`);
      naslovRow.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8ECF5" } };

      let meduzbir = 0;
      for (const s of stavke) {
        const row = sheet.getRow(currentRow++);
        row.values = [
          s.rb,
          s.sifra,
          s.opis,
          s.jedinica,
          Number(s.kolicina),
          Number(s.jedinicnaCijena),
          Number(s.ukupno),
        ];
        row.getCell(6).numFmt = KM_FORMAT;
        row.getCell(7).numFmt = KM_FORMAT;
        meduzbir += Number(s.ukupno);
      }
      ukupnoBezPdv += meduzbir;

      const meduzbirRow = sheet.getRow(currentRow++);
      meduzbirRow.getCell(3).value = `Međuzbir - ${naziv}`;
      meduzbirRow.getCell(3).font = { bold: true };
      meduzbirRow.getCell(7).value = meduzbir;
      meduzbirRow.getCell(7).numFmt = KM_FORMAT;
      meduzbirRow.getCell(7).font = { bold: true };
    }

    currentRow += 1;
    const pdv = ukupnoBezPdv * 0.17;
    const ukupnoSaPdv = ukupnoBezPdv + pdv;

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
    redZbir("Ukupno bez PDV-a", ukupnoBezPdv);
    redZbir("PDV 17%", pdv);
    redZbir("UKUPNO SA PDV-om", ukupnoSaPdv, true);

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }
}
