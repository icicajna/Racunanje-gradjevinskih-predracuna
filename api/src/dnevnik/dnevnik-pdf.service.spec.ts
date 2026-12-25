import type { DnevnikUnos, DnevnikZaglavlje, Predracun } from "@prisma/client";
import { renderDnevnikHtml } from "./dnevnik-pdf.service";

// Testiramo čistu render funkciju (bez Puppeteer-a): da HTML sadrži ključna polja
// zvaničnog obrasca, da su temperature formatirane i da su dnevni listovi
// poredani hronološki (List 1 prije List 2), bez obzira što ulaz dolazi desc.

function predracun(): Predracun {
  return {
    id: "p1",
    broj: "2026-001",
    nazivObjekta: "Stambeni objekat",
    investitor: "Investitor d.o.o.",
  } as unknown as Predracun;
}

function zaglavlje(): DnevnikZaglavlje {
  return {
    id: "z1",
    predracunId: "p1",
    izvodjacNaziv: "Gradnja d.o.o.",
    izvodjacAdresa: "Ulica 1, Sarajevo",
    izvodjacOIB: "12345678901",
    investitorAdresa: "Ulica 2",
    gradjevinaOpis: "Stambeni objekat - Sarajevo",
    dozvolaKlasa: "UP/I-361",
    dozvolaUrbroj: "12-04",
    dozvolaDatum: new Date("2026-01-10"),
    odgovornaOsobaIme: "Marko Marković",
    odgovornaOsobaAkt: "Odluka 1/2026",
    nadzorniInzenjeri: [{ ime: "Ana Anić", akt: "Odluka 2/2026" }],
    glavniNadzorniIme: "Ivan Ivić",
    glavniNadzorniAkt: "Odluka 3/2026",
    nadzorFirmaNaziv: "Nadzor d.o.o.",
    nadzorFirmaOIB: "99999999999",
    prijavaPocetka: new Date("2026-02-01"),
    pocetakRadova: new Date("2026-02-05"),
    zavrsetakRadova: null,
  } as unknown as DnevnikZaglavlje;
}

function unos(listBroj: number, datum: string, opis: string): DnevnikUnos {
  return {
    id: `u${listBroj}`,
    predracunId: "p1",
    listBroj,
    datum: new Date(datum),
    vremenskiUslovi: "Sunčano",
    temperaturaZraka: "18.5",
    vodostaj: "-",
    temperaturaGradiva: "20",
    brojRadnika: 5,
    radnaSnaga: "2 zidara, 3 pomoćna",
    mehanizacija: "bager",
    opisRadova: opis,
    materijalIsporucen: "cement",
    upisNadzora: "Nema primjedbi.",
    napomena: null,
    potpisVoditelj: "Marko Marković",
    potpisNadzor: "Ana Anić",
    autor: "Marko",
    createdAt: new Date(datum),
  } as unknown as DnevnikUnos;
}

describe("renderDnevnikHtml", () => {
  it("prikazuje naslovnu stranicu i ključna polja zaglavlja", () => {
    const html = renderDnevnikHtml(predracun(), zaglavlje(), []);
    expect(html).toContain("GRAĐEVINSKI DNEVNIK");
    expect(html).toContain("Gradnja d.o.o.");
    expect(html).toContain("Investitor d.o.o.");
    expect(html).toContain("UP/I-361");
    expect(html).toContain("Marko Marković");
    expect(html).toContain("Ana Anić");
    expect(html).toContain("Ivan Ivić");
    // Datum početka radova u našem formatu dd.mm.yyyy.
    expect(html).toContain("05.02.2026");
  });

  it("formatira temperature s °C i prikazuje uvjete dnevnog lista", () => {
    const html = renderDnevnikHtml(predracun(), zaglavlje(), [unos(1, "2026-03-01", "Iskop")]);
    expect(html).toContain("18.5 °C");
    expect(html).toContain("20.0 °C");
    expect(html).toContain("Sunčano");
    expect(html).toContain("List br.");
  });

  it("štampa dnevne listove hronološki (List 1 prije List 2) iako ulaz dolazi desc", () => {
    const unosiDesc = [unos(2, "2026-03-02", "Betoniranje"), unos(1, "2026-03-01", "Iskop")];
    const html = renderDnevnikHtml(predracun(), zaglavlje(), unosiDesc);
    expect(html.indexOf("Iskop")).toBeLessThan(html.indexOf("Betoniranje"));
  });

  it("radi i kad zaglavlje ne postoji (koristi podatke predračuna)", () => {
    const html = renderDnevnikHtml(predracun(), null, []);
    expect(html).toContain("Stambeni objekat");
    expect(html).toContain("Investitor d.o.o.");
    expect(html).toContain("Još nema dnevnih unosa");
  });
});
