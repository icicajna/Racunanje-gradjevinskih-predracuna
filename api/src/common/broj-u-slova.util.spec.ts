import { celiBrojUSlova, iznosUSlova } from "./broj-u-slova.util";

describe("celiBrojUSlova", () => {
  it("osnovni brojevi", () => {
    expect(celiBrojUSlova(0)).toBe("nula");
    expect(celiBrojUSlova(1)).toBe("jedan");
    expect(celiBrojUSlova(16)).toBe("šesnaest");
    expect(celiBrojUSlova(21)).toBe("dvadeset jedan");
    expect(celiBrojUSlova(100)).toBe("sto");
    expect(celiBrojUSlova(766)).toBe("sedamsto šezdeset šest");
  });

  it("hiljade s pravilnim oblikom i ženskim rodom", () => {
    expect(celiBrojUSlova(2000)).toBe("dvije hiljade");
    expect(celiBrojUSlova(5000)).toBe("pet hiljada");
    expect(celiBrojUSlova(8766)).toBe("osam hiljada sedamsto šezdeset šest");
  });

  it("milioni", () => {
    expect(celiBrojUSlova(1_000_000)).toBe("jedan milion");
    expect(celiBrojUSlova(2_000_000)).toBe("dva miliona");
  });
});

describe("iznosUSlova", () => {
  it("formatira iznos s feninzima kao NN/100 i velikim početnim slovom", () => {
    expect(iznosUSlova("8766.16")).toBe("Osam hiljada sedamsto šezdeset šest KM i 16/100");
    expect(iznosUSlova("0")).toBe("Nula KM i 00/100");
    expect(iznosUSlova("1.5")).toBe("Jedan KM i 50/100");
  });

  it("zaokružuje na fening i podnosi nevalidan ulaz", () => {
    expect(iznosUSlova("10.006")).toBe("Deset KM i 01/100");
    expect(iznosUSlova("-5")).toBe("Nula KM i 00/100");
  });
});
