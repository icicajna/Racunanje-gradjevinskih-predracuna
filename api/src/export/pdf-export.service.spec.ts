// Testovi za HTML izvoza predračuna. Cilj: dokazati da izvoz prikazuje TAČNO one
// iznose koje je izračunao ObracunService (jedini izvor istine), bez ikakvog
// ponovnog računanja floatom. Testira se čista funkcija renderPredracunHtml
// (bez Puppeteer-a). Pokreće se sa "npm test".
import { ObracunService } from "../obracun/obracun.service";
import { formatirajBrojKM } from "../common/format.util";
import { renderPredracunHtml } from "./pdf-export.service";
import { PredracunResponse, StavkaPredracunaResponse } from "../predracuni/predracun-response";

const obracun = new ObracunService();

// Pomoćna: napravi stavku s datim "ukupno" (ostala polja su minimalno popunjena).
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

// Napravi DTO čiji su međuzbiri i totali izračunati baš preko ObracunService-a
// (kao što to radi PredracuniService) - time test poredi izvoz sa motorom obračuna.
function napraviDto(grupeUlaz: { grupaRadova: string; ukupna: string[] }[]): PredracunResponse {
  const grupe = grupeUlaz.map((g) => {
    const stavke = g.ukupna.map((u, i) => stavka(i + 1, g.grupaRadova, u));
    return {
      grupaRadova: g.grupaRadova,
      stavke,
      meduzbir: obracun.izracunajMeduzbirGrupe(stavke.map((s) => ({ ukupno: s.ukupno }))),
    };
  });
  const sveStavke = grupe.flatMap((g) => g.stavke);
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
    stavke: sveStavke,
    grupe,
    totals: obracun.izracunajTotals(sveStavke.map((s) => ({ ukupno: s.ukupno }))),
  };
}

describe("renderPredracunHtml", () => {
  it("prikazuje totale (bez PDV, PDV, sa PDV) tačno kako ih je izračunao ObracunService", () => {
    const dto = napraviDto([
      { grupaRadova: "ZEMLJANI RADOVI", ukupna: ["620.40", "2948.04", "2185.00"] },
      { grupaRadova: "BETONSKI RADOVI", ukupna: ["3070.20", "1883.20", "1386.80", "92.52"] },
    ]);

    const html = renderPredracunHtml(dto);

    // Totali u HTML-u moraju biti identični motoru obračuna (12186.16 / 2071.65 / 14257.81).
    expect(dto.totals.ukupnoBezPdv).toBe("12186.16");
    expect(dto.totals.pdv).toBe("2071.65");
    expect(dto.totals.ukupnoSaPdv).toBe("14257.81");
    expect(html).toContain(formatirajBrojKM(dto.totals.ukupnoBezPdv)); // "12.186,16 KM"
    expect(html).toContain(formatirajBrojKM(dto.totals.pdv));
    expect(html).toContain(formatirajBrojKM(dto.totals.ukupnoSaPdv));
  });

  it("prikazuje međuzbir svake grupe tačno onako kako ga je izračunao ObracunService", () => {
    const dto = napraviDto([
      { grupaRadova: "ZEMLJANI RADOVI", ukupna: ["620.40", "2948.04", "2185.00"] },
      { grupaRadova: "BETONSKI RADOVI", ukupna: ["3070.20", "1883.20", "1386.80", "92.52"] },
    ]);

    const html = renderPredracunHtml(dto);

    for (const grupa of dto.grupe) {
      expect(html).toContain(formatirajBrojKM(grupa.meduzbir));
    }
  });

  it("NE preračunava sam - vjeruje gotovom međuzbiru/totalu iz DTO-a (izvor istine je obračun)", () => {
    // Namjerno postavljamo međuzbir i total na vrijednosti koje se NE slažu sa
    // prostim zbirom stavki. Ako izvoz prikaže baš te vrijednosti, dokaz je da
    // ništa ne računa sam (nego koristi već izračunate iznose).
    const dto = napraviDto([{ grupaRadova: "ZEMLJANI RADOVI", ukupna: ["100.00", "200.00"] }]);
    dto.grupe[0].meduzbir = "999.99";
    dto.totals = { ukupnoBezPdv: "888.88", pdv: "151.11", ukupnoSaPdv: "1039.99" };

    const html = renderPredracunHtml(dto);

    expect(html).toContain(formatirajBrojKM("999.99"));
    expect(html).toContain(formatirajBrojKM("888.88"));
    expect(html).toContain(formatirajBrojKM("1039.99"));
  });
});
