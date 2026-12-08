import { ObracunService } from "./obracun.service";

describe("ObracunService", () => {
  let service: ObracunService;

  beforeEach(() => {
    service = new ObracunService();
  });

  describe("izracunajAnalizuCijene", () => {
    it("zbraja utrošak × cijena po tipu resursa i primjenjuje koeficijent", () => {
      const rezultat = service.izracunajAnalizuCijene(
        [
          { tip: "MATERIJAL", utrosak: "1.00", cijena: "130.00" }, // 130.00
          { tip: "RAD", utrosak: "1.00", cijena: "9.00" }, // 9.00
          { tip: "RAD", utrosak: "1.50", cijena: "6.50" }, // 9.75
          { tip: "MASINA", utrosak: "0.30", cijena: "12.00" }, // 3.60
        ],
        "1.075",
      );

      // direktni trošak = 130.00 + 9.00 + 9.75 + 3.60 = 152.35
      expect(rezultat.materijal).toBe("130.00");
      expect(rezultat.rad).toBe("18.75");
      expect(rezultat.masine).toBe("3.60");
      expect(rezultat.direktniTrosak).toBe("152.35");
      // 152.35 * 1.075 = 163.77625 -> zaokruženo na 163.78
      expect(rezultat.jedinicnaCijena).toBe("163.78");
    });

    it("vraća nule kada nema stavki resursa", () => {
      const rezultat = service.izracunajAnalizuCijene([], "1.075");
      expect(rezultat.materijal).toBe("0.00");
      expect(rezultat.rad).toBe("0.00");
      expect(rezultat.masine).toBe("0.00");
      expect(rezultat.direktniTrosak).toBe("0.00");
      expect(rezultat.jedinicnaCijena).toBe("0.00");
    });

    it("zaokruživa na pola gore (round half up) na ivici zaokruživanja", () => {
      // direktni trošak = 2.135, * 1.075 = 2.295125 -> treća decimala 5 -> 2.30
      const rezultat = service.izracunajAnalizuCijene(
        [{ tip: "MATERIJAL", utrosak: "1.00", cijena: "2.135" }],
        "1.075",
      );
      expect(rezultat.jedinicnaCijena).toBe("2.30");
    });
  });

  describe("izracunajUkupnoStavke", () => {
    it("množi količinu i jediničnu cijenu i zaokružuje na 2 decimale", () => {
      expect(service.izracunajUkupnoStavke("18", "163.78")).toBe("2948.04");
    });

    it("radi i sa decimalnim količinama", () => {
      expect(service.izracunajUkupnoStavke("2.5", "10.004")).toBe("25.01");
    });
  });

  describe("izracunajMeduzbirGrupe", () => {
    it("sabira ukupno svih stavki grupe", () => {
      const meduzbir = service.izracunajMeduzbirGrupe([
        { ukupno: "620.40" },
        { ukupno: "2948.04" },
        { ukupno: "2185.00" },
      ]);
      expect(meduzbir).toBe("5753.44");
    });

    it("vraća 0.00 za praznu grupu", () => {
      expect(service.izracunajMeduzbirGrupe([])).toBe("0.00");
    });
  });

  describe("izracunajTotals", () => {
    it("računa ukupno bez PDV-a, PDV 17% i ukupno sa PDV-om", () => {
      const totals = service.izracunajTotals([
        { ukupno: "620.40" },
        { ukupno: "2948.04" },
        { ukupno: "2185.00" },
        { ukupno: "3070.20" },
        { ukupno: "1883.20" },
        { ukupno: "1386.80" },
        { ukupno: "92.52" },
      ]);

      expect(totals.ukupnoBezPdv).toBe("12186.16");
      // 12186.16 * 0.17 = 2071.6472 -> 2071.65
      expect(totals.pdv).toBe("2071.65");
      expect(totals.ukupnoSaPdv).toBe("14257.81");
    });

    it("vraća nule za predračun bez stavki", () => {
      const totals = service.izracunajTotals([]);
      expect(totals.ukupnoBezPdv).toBe("0.00");
      expect(totals.pdv).toBe("0.00");
      expect(totals.ukupnoSaPdv).toBe("0.00");
    });
  });

  describe("generisiBrojPredracuna", () => {
    it("formatira broj kao PR-YYYY-NNN sa tri cifre", () => {
      expect(service.generisiBrojPredracuna(2026, 1)).toBe("PR-2026-001");
      expect(service.generisiBrojPredracuna(2026, 23)).toBe("PR-2026-023");
    });

    it("ne skraćuje kada je redni broj veći od 999", () => {
      expect(service.generisiBrojPredracuna(2026, 1234)).toBe("PR-2026-1234");
    });

    it("koristi zadati prefiks (npr. za javne predračune)", () => {
      expect(service.generisiBrojPredracuna(2026, 1, "IZR")).toBe("IZR-2026-001");
    });
  });

  describe("izracunajAvansKumulativno", () => {
    it("računa proporcionalni dio avansa prema omjeru izvršenja", () => {
      // avans 30% od 14.257,81 = 4277.343 -> na 40% izvršenja = 1710.9372 -> 1710.94
      expect(service.izracunajAvansKumulativno("4277.34", "0.4")).toBe("1710.94");
    });

    it("vraća cijeli avans pri omjeru 1 (100% izvršenja)", () => {
      expect(service.izracunajAvansKumulativno("4277.34", "1")).toBe("4277.34");
    });

    it("vraća 0.00 kada nema avansa", () => {
      expect(service.izracunajAvansKumulativno("0", "0.5")).toBe("0.00");
    });

    it("dozvoljava omjer preko 1 (višak izvedenih radova)", () => {
      expect(service.izracunajAvansKumulativno("1000.00", "1.1")).toBe("1100.00");
    });
  });

  describe("izracunajGaranciju", () => {
    it("računa zadržanu garanciju kao procenat osnovice bez PDV-a", () => {
      expect(service.izracunajGaranciju("1000.00", "5")).toBe("50.00");
    });

    it("vraća 0.00 kada je procenat garancije 0", () => {
      expect(service.izracunajGaranciju("1000.00", "0")).toBe("0.00");
    });

    it("zaokružuje na 2 decimale", () => {
      expect(service.izracunajGaranciju("333.33", "5")).toBe("16.67");
    });
  });

  describe("oduzmiIznose", () => {
    it("oduzima dva iznosa i zaokružuje", () => {
      expect(service.oduzmiIznose("1710.94", "854.60")).toBe("856.34");
    });

    it("vraća 0.00 kada su iznosi jednaki", () => {
      expect(service.oduzmiIznose("500.00", "500.00")).toBe("0.00");
    });

    it("dozvoljava negativan rezultat", () => {
      expect(service.oduzmiIznose("100.00", "250.00")).toBe("-150.00");
    });
  });
});
