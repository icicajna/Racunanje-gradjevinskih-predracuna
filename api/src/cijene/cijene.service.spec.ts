// Testovi za CijeneService (orkestracija izmjene cijena i uvoza cjenovnika).
// Parsiranje/validaciju radi pravi CijeneImportService (čist), a NormativiService
// i PredracuniService su mock-ovani da test ne dira bazu. Pokreće se sa "npm test".
import { BadRequestException } from "@nestjs/common";
import { CijeneService } from "./cijene.service";
import { CijeneImportService } from "./cijene-import.service";

function napraviServis() {
  // Dvije poznate šifre u "bazi": SIF-1 -> r1, SIF-2 -> r2.
  const normativiService = {
    listResursi: jest.fn().mockResolvedValue([
      { id: "r1", sifra: "SIF-1" },
      { id: "r2", sifra: "SIF-2" },
    ]),
    updateResursCijena: jest.fn().mockResolvedValue({ id: "r1", sifra: "SIF-1", cijena: "150.00" }),
    updateResursCijene: jest.fn().mockResolvedValue(undefined),
  };
  const predracuniService = {
    preracunajStavkeZaResurse: jest
      .fn()
      .mockResolvedValue({ azuriranoStavki: 5, azuriranoPredracuna: 2 }),
  };
  const importService = new CijeneImportService();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const servis = new CijeneService(normativiService as any, predracuniService as any, importService);
  return { servis, normativiService, predracuniService };
}

function csvFajl(sadrzaj: string): Express.Multer.File {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { originalname: "cjenovnik.csv", mimetype: "text/csv", buffer: Buffer.from(sadrzaj) } as any;
}

describe("CijeneService", () => {
  describe("uveziCjenovnik", () => {
    it("upisuje samo validne cijene, prijavljuje nepoznate šifre i greške, i pokreće kaskadu", async () => {
      const { servis, normativiService, predracuniService } = napraviServis();
      const csv = ["sifra;cijena", "SIF-1;150,00", "SIF-2;abc", "SIF-3;10"].join("\n");

      const rezultat = await servis.uveziCjenovnik(csvFajl(csv));

      // SIF-1 validna (150,00 -> 150.00), SIF-2 neispravna cijena, SIF-3 nepoznata.
      expect(rezultat.azurirano).toBe(1);
      expect(rezultat.nepoznateSifre).toEqual(["SIF-3"]);
      expect(rezultat.greske).toHaveLength(1);
      expect(rezultat.greske[0].red).toBe(3); // SIF-2 je u 3. redu fajla (1=header)

      // Atomski upis cijena samo za validan red.
      expect(normativiService.updateResursCijene).toHaveBeenCalledTimes(1);
      expect(normativiService.updateResursCijene).toHaveBeenCalledWith([
        { id: "r1", cijena: "150.00", izvorCijene: undefined },
      ]);

      // Kaskadno preračunavanje pozvano s id-om validnog resursa; brojevi se prenose.
      expect(predracuniService.preracunajStavkeZaResurse).toHaveBeenCalledWith(["r1"]);
      expect(rezultat.azuriranoStavki).toBe(5);
      expect(rezultat.azuriranoPredracuna).toBe(2);
    });

    it("baca grešku kada fajl nije priložen", async () => {
      const { servis } = napraviServis();
      await expect(servis.uveziCjenovnik(undefined)).rejects.toBeInstanceOf(BadRequestException);
    });

    it("baca grešku kada fajl nema prepoznatljivih redova", async () => {
      const { servis } = napraviServis();
      await expect(servis.uveziCjenovnik(csvFajl("nekaKolona\nvrijednost"))).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe("azurirajCijenu", () => {
    it("ažurira jednu cijenu i vrati broj preračunatih stavki/predračuna", async () => {
      const { servis, normativiService, predracuniService } = napraviServis();

      const rezultat = await servis.azurirajCijenu("r1", "150.00", "Ponuda X");

      expect(normativiService.updateResursCijena).toHaveBeenCalledWith("r1", "150.00", "Ponuda X");
      expect(predracuniService.preracunajStavkeZaResurse).toHaveBeenCalledWith(["r1"]);
      expect(rezultat.azuriranoStavki).toBe(5);
      expect(rezultat.azuriranoPredracuna).toBe(2);
      expect(rezultat.resurs).toEqual({ id: "r1", sifra: "SIF-1", cijena: "150.00" });
    });
  });
});
