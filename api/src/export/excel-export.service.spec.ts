// Test za Excel izvoz: generiše .xlsx, učita ga nazad i provjeri da ćelije
// međuzbira i ukupnih iznosa sadrže TAČNO vrijednosti iz ObracunService-a
// (bez ponovnog računanja floatom). Pokreće se sa "npm test".
import ExcelJS from "exceljs";
import { ExcelExportService } from "./excel-export.service";
import { ObracunService } from "../obracun/obracun.service";
import { PredracunResponse, StavkaPredracunaResponse } from "../predracuni/predracun-response";

const obracun = new ObracunService();

function stavka(rb: number, grupaRadova: string, ukupno: string): StavkaPredracunaResponse {
  return {
    id: `s${rb}`,
    rb,
    normativId: null,
    sifra: `SIF-${rb}`,
    opis: `Pozicija ${rb}`,
    operacija: null,
    poglavlje: null,
    grupe: null,
    jedinica: "m2",
    grupaRadova,
    kolicina: "1.000",
    jedinicnaCijena: ukupno,
    ukupno,
    rucnaStavka: true,
    analiza: null,
  };
}

function napraviDto(): PredracunResponse {
  const stavke = [
    stavka(1, "ZEMLJANI RADOVI", "620.40"),
    stavka(2, "ZEMLJANI RADOVI", "2948.04"),
    stavka(3, "ZEMLJANI RADOVI", "2185.00"),
  ];
  const meduzbir = obracun.izracunajMeduzbirGrupe(stavke.map((s) => ({ ukupno: s.ukupno })));
  const totals = obracun.izracunajTotals(stavke.map((s) => ({ ukupno: s.ukupno })));
  return {
    id: "p1",
    broj: "PR-2026-001",
    nazivObjekta: "Test objekat",
    investitor: "Test investitor",
    investitorAdresa: null,
    investitorId: null,
    datum: new Date("2026-03-05T00:00:00Z"),
    koeficijent: "1.075",
    status: "NACRT",
    javni: false,
    avansProcenat: null,
    garancijaProcenat: null,
    updatedAt: new Date("2026-03-05T00:00:00Z"),
    stavke,
    grupe: [{ grupaRadova: "ZEMLJANI RADOVI", stavke, meduzbir }],
    totals,
  };
}

// Vrati vrijednost ćelije u koloni 7 (iznos) za red čija kolona 6 ILI 3 sadrži labelu.
function iznosZaLabelu(sheet: ExcelJS.Worksheet, labela: string): number | undefined {
  let rezultat: number | undefined;
  sheet.eachRow((row) => {
    const c6 = row.getCell(6).value;
    const c3 = row.getCell(3).value;
    if (c6 === labela || (typeof c3 === "string" && c3.startsWith(labela))) {
      rezultat = Number(row.getCell(7).value);
    }
  });
  return rezultat;
}

describe("ExcelExportService", () => {
  it("upisuje međuzbir i totale tačno onako kako ih je izračunao ObracunService", async () => {
    const dto = napraviDto();
    const buffer = await new ExcelExportService().generisiExcel(dto);

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as ExcelJS.Buffer);
    const sheet = wb.worksheets[0];

    expect(iznosZaLabelu(sheet, "Međuzbir -")).toBeCloseTo(Number(dto.grupe[0].meduzbir), 2);
    expect(iznosZaLabelu(sheet, "Ukupno bez PDV-a")).toBeCloseTo(Number(dto.totals.ukupnoBezPdv), 2);
    expect(iznosZaLabelu(sheet, "PDV 17%")).toBeCloseTo(Number(dto.totals.pdv), 2);
    expect(iznosZaLabelu(sheet, "UKUPNO SA PDV-om")).toBeCloseTo(Number(dto.totals.ukupnoSaPdv), 2);
  });
});
