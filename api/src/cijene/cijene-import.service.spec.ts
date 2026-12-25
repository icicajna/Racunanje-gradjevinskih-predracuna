// Automatski testovi (Jest) za CijeneImportService: da normalizacija cijene
// (razni zapisi brojeva) i validacija uvezenih redova rade ispravno. Čista
// logika se testira bez pravih fajlova/baze. Pokretanje: "npm test".
import ExcelJS from "exceljs";
import { CijeneImportService } from "./cijene-import.service";

describe("CijeneImportService", () => {
  let service: CijeneImportService;

  beforeEach(() => {
    service = new CijeneImportService();
  });

  describe("normalizujCijenu", () => {
    it("prihvata standardni decimalni zapis", () => {
      expect(service.normalizujCijenu("150.5")).toBe("150.50");
      expect(service.normalizujCijenu("150")).toBe("150.00");
    });

    it("prihvata bosanski decimalni zapis sa zarezom", () => {
      expect(service.normalizujCijenu("150,50")).toBe("150.50");
    });

    it("prihvata bosanski format sa hiljadama", () => {
      expect(service.normalizujCijenu("1.234,56")).toBe("1234.56");
    });

    it("odbija negativnu cijenu", () => {
      expect(service.normalizujCijenu("-10")).toBeNull();
    });

    it("odbija nulu", () => {
      expect(service.normalizujCijenu("0")).toBeNull();
    });

    it("odbija tekstualnu vrijednost", () => {
      expect(service.normalizujCijenu("nije broj")).toBeNull();
    });

    it("odbija prazan unos", () => {
      expect(service.normalizujCijenu("")).toBeNull();
      expect(service.normalizujCijenu(undefined)).toBeNull();
    });
  });

  describe("validirajRedove", () => {
    const poznatiResursi = new Map<string, string>([
      ["MAS-BAGER", "res-1"],
      ["MAT-CEMENT", "res-2"],
    ]);

    it("prepoznaje validne redove i vraća resursId po šifri", () => {
      const rezultat = service.validirajRedove(
        [{ sifra: "MAS-BAGER", cijena: "25,00" }, { sifra: "MAT-CEMENT", cijena: "0.30" }],
        poznatiResursi,
      );
      expect(rezultat.validni).toEqual([
        { sifra: "MAS-BAGER", resursId: "res-1", cijena: "25.00", izvor: undefined },
        { sifra: "MAT-CEMENT", resursId: "res-2", cijena: "0.30", izvor: undefined },
      ]);
      expect(rezultat.nepoznateSifre).toEqual([]);
      expect(rezultat.greske).toEqual([]);
    });

    it("prijavljuje nepoznatu šifru bez prekida obrade ostatka", () => {
      const rezultat = service.validirajRedove(
        [{ sifra: "NE-POSTOJI", cijena: "10" }, { sifra: "MAS-BAGER", cijena: "25" }],
        poznatiResursi,
      );
      expect(rezultat.nepoznateSifre).toEqual(["NE-POSTOJI"]);
      expect(rezultat.validni).toHaveLength(1);
      expect(rezultat.validni[0].sifra).toBe("MAS-BAGER");
    });

    it("prijavljuje grešku za neispravnu cijenu sa brojem reda", () => {
      const rezultat = service.validirajRedove(
        [{ sifra: "MAS-BAGER", cijena: "abc" }],
        poznatiResursi,
      );
      expect(rezultat.greske).toEqual([
        { red: 2, poruka: 'Neispravna cijena za šifru "MAS-BAGER": "abc".' },
      ]);
      expect(rezultat.validni).toEqual([]);
    });

    it("prijavljuje grešku kada nedostaje šifra", () => {
      const rezultat = service.validirajRedove([{ sifra: "", cijena: "10" }], poznatiResursi);
      expect(rezultat.greske).toEqual([{ red: 2, poruka: "Nedostaje šifra resursa." }]);
    });

    it("vraća prazan rezultat za prazan fajl (nema redova)", () => {
      const rezultat = service.validirajRedove([], poznatiResursi);
      expect(rezultat).toEqual({ validni: [], nepoznateSifre: [], greske: [] });
    });

    it("prihvata opcioni izvor cijene", () => {
      const rezultat = service.validirajRedove(
        [{ sifra: "MAS-BAGER", cijena: "25", izvor: "Ponuda dobavljača X" }],
        poznatiResursi,
      );
      expect(rezultat.validni[0].izvor).toBe("Ponuda dobavljača X");
    });
  });

  describe("parsirajCsv", () => {
    it("parsira CSV sa zarezom kao separatorom", () => {
      const csv = "Šifra,Cijena,Izvor\nMAS-BAGER,25.00,gradi.ba\nMAT-CEMENT,0.30,";
      const redovi = service.parsirajCsv(csv);
      expect(redovi).toEqual([
        { sifra: "MAS-BAGER", cijena: "25.00", izvor: "gradi.ba" },
        { sifra: "MAT-CEMENT", cijena: "0.30", izvor: undefined },
      ]);
    });

    it("parsira CSV sa tačka-zarezom kao separatorom", () => {
      const csv = "Šifra;Cijena\nMAS-BAGER;25,00";
      const redovi = service.parsirajCsv(csv);
      expect(redovi).toEqual([{ sifra: "MAS-BAGER", cijena: "25,00", izvor: undefined }]);
    });

    it("vraća praznu listu za fajl bez prepoznatljivog zaglavlja", () => {
      expect(service.parsirajCsv("besmislen,sadrzaj\n1,2")).toEqual([]);
    });

    it("vraća praznu listu za prazan fajl", () => {
      expect(service.parsirajCsv("")).toEqual([]);
    });
  });

  describe("izvuciRedoveIzRadnogLista (ExcelJS)", () => {
    it("pronalazi zaglavlje i izvlači redove iz .xlsx radnog lista", () => {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet("Cjenovnik");
      sheet.addRow(["Interni naslov dokumenta"]);
      sheet.addRow(["Šifra", "Naziv", "Cijena", "Izvor"]);
      sheet.addRow(["MAS-BAGER", "Bager-utovarivač", 25, "gradi.ba"]);
      sheet.addRow(["MAT-CEMENT", "Cement PC 30", "0,30", ""]);

      const redovi = service.izvuciRedoveIzRadnogLista(sheet);
      expect(redovi).toEqual([
        { sifra: "MAS-BAGER", cijena: "25", izvor: "gradi.ba" },
        { sifra: "MAT-CEMENT", cijena: "0,30", izvor: undefined },
      ]);
    });
  });
});
