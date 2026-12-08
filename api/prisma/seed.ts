import { PrismaClient, TipResursa } from "@prisma/client";
import Decimal from "decimal.js";
import * as bcrypt from "bcryptjs";
import { ObracunService } from "../src/obracun/obracun.service";

const prisma = new PrismaClient();
const obracun = new ObracunService();

/**
 * DEMO podaci - približne vrijednosti utroška i cijena, isključivo za
 * demonstraciju aplikacije. Prije stvarne upotrebe OBAVEZNO provjeriti
 * i zamijeniti stvarnim normativima (vidi README, poglavlje o
 * ExternalNormativiSource).
 */

type ResursSeed = {
  tip: TipResursa;
  sifra: string;
  naziv: string;
  jedinica: string;
  cijena: string;
};

const resursi: ResursSeed[] = [
  // MATERIJAL
  { tip: "MATERIJAL", sifra: "MAT-BETON-C25", naziv: "Beton C25/30", jedinica: "m3", cijena: "130.00" },
  { tip: "MATERIJAL", sifra: "MAT-BETON-MRSAV", naziv: "Mršavi beton (podložni)", jedinica: "m3", cijena: "95.00" },
  { tip: "MATERIJAL", sifra: "MAT-ARM-REBRASTA", naziv: "Rebrasta armatura RA 400/500-2", jedinica: "kg", cijena: "1.85" },
  { tip: "MATERIJAL", sifra: "MAT-ARM-MREZA", naziv: "Armaturna mreža Q-131", jedinica: "m2", cijena: "4.50" },
  { tip: "MATERIJAL", sifra: "MAT-OPLATA", naziv: "Oplatni materijal (daska/panel)", jedinica: "m2", cijena: "8.50" },
  { tip: "MATERIJAL", sifra: "MAT-BLOK-GITER", naziv: "Giter blok 20cm", jedinica: "kom", cijena: "1.20" },
  { tip: "MATERIJAL", sifra: "MAT-BLOK-TERMO", naziv: "Termoblok 25cm", jedinica: "kom", cijena: "1.60" },
  { tip: "MATERIJAL", sifra: "MAT-BLOK-PREGRADNI", naziv: "Pregradni blok 10cm", jedinica: "kom", cijena: "0.90" },
  { tip: "MATERIJAL", sifra: "MAT-MALTER-ZIDANJE", naziv: "Produžni malter za zidanje (suhi)", jedinica: "kg", cijena: "0.20" },
  { tip: "MATERIJAL", sifra: "MAT-CEMENT", naziv: "Cement PC 30", jedinica: "kg", cijena: "0.25" },
  { tip: "MATERIJAL", sifra: "MAT-PIJESAK", naziv: "Pijesak riječni", jedinica: "m3", cijena: "35.00" },
  { tip: "MATERIJAL", sifra: "MAT-MALTER-GOTOV", naziv: "Gotov produžni malter za grubo malterisanje", jedinica: "kg", cijena: "0.18" },
  { tip: "MATERIJAL", sifra: "MAT-GLET-MASA", naziv: "Glet masa za fino malterisanje", jedinica: "kg", cijena: "0.40" },
  { tip: "MATERIJAL", sifra: "MAT-LIJEPILO-KER", naziv: "Lijepilo za keramiku", jedinica: "kg", cijena: "0.60" },
  { tip: "MATERIJAL", sifra: "MAT-KERAMIKA", naziv: "Keramičke pločice (zid/pod)", jedinica: "m2", cijena: "18.00" },
  { tip: "MATERIJAL", sifra: "MAT-GRES", naziv: "Gres pločice (vanjske)", jedinica: "m2", cijena: "22.00" },
  { tip: "MATERIJAL", sifra: "MAT-FUGA", naziv: "Fuga masa", jedinica: "kg", cijena: "1.50" },
  { tip: "MATERIJAL", sifra: "MAT-HIDROIZOL-TRAKA", naziv: "Hidroizolaciona traka (bitumenska)", jedinica: "m2", cijena: "9.50" },
  { tip: "MATERIJAL", sifra: "MAT-HIDROIZOL-PREMAZ", naziv: "Hidroizolacioni premaz", jedinica: "kg", cijena: "3.20" },
  { tip: "MATERIJAL", sifra: "MAT-TAMPON", naziv: "Tamponski sloj (šljunak/drobljenac)", jedinica: "m3", cijena: "28.00" },
  { tip: "MATERIJAL", sifra: "MAT-GEOTEKSTIL", naziv: "Geotekstil", jedinica: "m2", cijena: "2.20" },
  // RAD
  { tip: "RAD", sifra: "RAD-KV", naziv: "Kvalifikovani radnik (zidar/tesar)", jedinica: "h", cijena: "9.00" },
  { tip: "RAD", sifra: "RAD-NKV", naziv: "Nekvalifikovani radnik", jedinica: "h", cijena: "6.50" },
  { tip: "RAD", sifra: "RAD-ARM", naziv: "Armirač", jedinica: "h", cijena: "9.50" },
  { tip: "RAD", sifra: "RAD-KERAMICAR", naziv: "Keramičar", jedinica: "h", cijena: "10.00" },
  { tip: "RAD", sifra: "RAD-IZOLATER", naziv: "Izolater", jedinica: "h", cijena: "9.50" },
  { tip: "RAD", sifra: "RAD-RUKOVALAC", naziv: "Rukovalac mašinom", jedinica: "h", cijena: "11.00" },
  // MASINA
  { tip: "MASINA", sifra: "MAS-BAGER", naziv: "Bager-utovarivač", jedinica: "h", cijena: "45.00" },
  { tip: "MASINA", sifra: "MAS-VIBRO-PLOCA", naziv: "Vibro ploča", jedinica: "h", cijena: "8.00" },
  { tip: "MASINA", sifra: "MAS-MIKSER-BETON", naziv: "Mješalica za beton", jedinica: "h", cijena: "12.00" },
  { tip: "MASINA", sifra: "MAS-SKELA", naziv: "Skela (zakup)", jedinica: "h", cijena: "1.50" },
  { tip: "MASINA", sifra: "MAS-KOMPRESOR", naziv: "Kompresor", jedinica: "h", cijena: "7.00" },
  { tip: "MASINA", sifra: "MAS-PLAMENIK", naziv: "Plamenik za hidroizolaciju", jedinica: "h", cijena: "4.00" },
];

type NormativSeed = {
  sifra: string;
  naziv: string;
  opis?: string;
  jedinica: string;
  grupaRadova: string;
  stavke: { resursSifra: string; utrosak: string }[];
};

const GRUPA = {
  ZEMLJANI: "Zemljani radovi",
  BETONSKI: "Betonski radovi",
  ARMIRACKI: "Armirački radovi",
  ZIDARSKI: "Zidarski radovi",
  MALTERSKI: "Malterski radovi",
  KERAMICARSKI: "Keramičarski radovi",
  HIDROIZOLACIJA: "Hidroizolacija",
};

const normativi: NormativSeed[] = [
  // Zemljani radovi
  {
    sifra: "ZR-01",
    naziv: "Mašinski iskop zemlje III kategorije",
    jedinica: "m3",
    grupaRadova: GRUPA.ZEMLJANI,
    stavke: [
      { resursSifra: "MAS-BAGER", utrosak: "0.08" },
      { resursSifra: "RAD-RUKOVALAC", utrosak: "0.08" },
      { resursSifra: "RAD-NKV", utrosak: "0.05" },
    ],
  },
  {
    sifra: "ZR-02",
    naziv: "Ručni iskop zemlje III kategorije",
    jedinica: "m3",
    grupaRadova: GRUPA.ZEMLJANI,
    stavke: [{ resursSifra: "RAD-NKV", utrosak: "2.50" }],
  },
  {
    sifra: "ZR-03",
    naziv: "Nabavka i ugradnja tamponskog sloja ispod temelja",
    jedinica: "m3",
    grupaRadova: GRUPA.ZEMLJANI,
    stavke: [
      { resursSifra: "MAT-TAMPON", utrosak: "1.05" },
      { resursSifra: "MAS-VIBRO-PLOCA", utrosak: "0.30" },
      { resursSifra: "RAD-NKV", utrosak: "0.40" },
    ],
  },
  {
    sifra: "ZR-04",
    naziv: "Planiranje i nabijanje posteljice",
    jedinica: "m2",
    grupaRadova: GRUPA.ZEMLJANI,
    stavke: [
      { resursSifra: "MAS-VIBRO-PLOCA", utrosak: "0.05" },
      { resursSifra: "RAD-NKV", utrosak: "0.05" },
    ],
  },
  {
    sifra: "ZR-05",
    naziv: "Zatrpavanje rova sa nabijanjem",
    jedinica: "m3",
    grupaRadova: GRUPA.ZEMLJANI,
    stavke: [
      { resursSifra: "RAD-NKV", utrosak: "1.20" },
      { resursSifra: "MAS-VIBRO-PLOCA", utrosak: "0.15" },
    ],
  },
  {
    sifra: "ZR-06",
    naziv: "Razastiranje geotekstila",
    jedinica: "m2",
    grupaRadova: GRUPA.ZEMLJANI,
    stavke: [
      { resursSifra: "MAT-GEOTEKSTIL", utrosak: "1.05" },
      { resursSifra: "RAD-NKV", utrosak: "0.05" },
    ],
  },
  // Betonski radovi
  {
    sifra: "BR-01",
    naziv: "Betoniranje temelja, beton C25/30",
    jedinica: "m3",
    grupaRadova: GRUPA.BETONSKI,
    stavke: [
      { resursSifra: "MAT-BETON-C25", utrosak: "1.00" },
      { resursSifra: "MAS-MIKSER-BETON", utrosak: "0.30" },
      { resursSifra: "RAD-KV", utrosak: "1.00" },
      { resursSifra: "RAD-NKV", utrosak: "1.50" },
    ],
  },
  {
    sifra: "BR-02",
    naziv: "Betoniranje AB ploče, beton C25/30",
    jedinica: "m3",
    grupaRadova: GRUPA.BETONSKI,
    stavke: [
      { resursSifra: "MAT-BETON-C25", utrosak: "1.00" },
      { resursSifra: "MAS-MIKSER-BETON", utrosak: "0.30" },
      { resursSifra: "RAD-KV", utrosak: "1.30" },
      { resursSifra: "RAD-NKV", utrosak: "1.80" },
    ],
  },
  {
    sifra: "BR-03",
    naziv: "Betoniranje AB zidova, beton C25/30",
    jedinica: "m3",
    grupaRadova: GRUPA.BETONSKI,
    stavke: [
      { resursSifra: "MAT-BETON-C25", utrosak: "1.00" },
      { resursSifra: "MAT-OPLATA", utrosak: "4.50" },
      { resursSifra: "RAD-KV", utrosak: "2.00" },
      { resursSifra: "RAD-NKV", utrosak: "2.50" },
    ],
  },
  {
    sifra: "BR-04",
    naziv: "Izrada oplate za temelje",
    jedinica: "m2",
    grupaRadova: GRUPA.BETONSKI,
    stavke: [
      { resursSifra: "MAT-OPLATA", utrosak: "1.10" },
      { resursSifra: "RAD-KV", utrosak: "0.60" },
      { resursSifra: "RAD-NKV", utrosak: "0.40" },
    ],
  },
  {
    sifra: "BR-05",
    naziv: "Izrada podložnog (mršavog) betona",
    jedinica: "m3",
    grupaRadova: GRUPA.BETONSKI,
    stavke: [
      { resursSifra: "MAT-BETON-MRSAV", utrosak: "1.00" },
      { resursSifra: "MAS-MIKSER-BETON", utrosak: "0.25" },
      { resursSifra: "RAD-NKV", utrosak: "1.20" },
    ],
  },
  // Armirački radovi
  {
    sifra: "AR-01",
    naziv: "Izrada i ugradnja armature temelja",
    jedinica: "kg",
    grupaRadova: GRUPA.ARMIRACKI,
    stavke: [
      { resursSifra: "MAT-ARM-REBRASTA", utrosak: "1.00" },
      { resursSifra: "RAD-ARM", utrosak: "0.03" },
    ],
  },
  {
    sifra: "AR-02",
    naziv: "Izrada i ugradnja armature AB ploče",
    jedinica: "kg",
    grupaRadova: GRUPA.ARMIRACKI,
    stavke: [
      { resursSifra: "MAT-ARM-REBRASTA", utrosak: "1.00" },
      { resursSifra: "RAD-ARM", utrosak: "0.025" },
    ],
  },
  {
    sifra: "AR-03",
    naziv: "Izrada i ugradnja armature AB zidova i stubova",
    jedinica: "kg",
    grupaRadova: GRUPA.ARMIRACKI,
    stavke: [
      { resursSifra: "MAT-ARM-REBRASTA", utrosak: "1.00" },
      { resursSifra: "RAD-ARM", utrosak: "0.035" },
    ],
  },
  {
    sifra: "AR-04",
    naziv: "Izrada i ugradnja armaturnih mreža",
    jedinica: "m2",
    grupaRadova: GRUPA.ARMIRACKI,
    stavke: [
      { resursSifra: "MAT-ARM-MREZA", utrosak: "1.00" },
      { resursSifra: "RAD-ARM", utrosak: "0.10" },
    ],
  },
  // Zidarski radovi
  {
    sifra: "ZID-01",
    naziv: "Zidanje giter blokom 20cm",
    jedinica: "m2",
    grupaRadova: GRUPA.ZIDARSKI,
    stavke: [
      { resursSifra: "MAT-BLOK-GITER", utrosak: "12.50" },
      { resursSifra: "MAT-MALTER-ZIDANJE", utrosak: "12.00" },
      { resursSifra: "RAD-KV", utrosak: "0.90" },
      { resursSifra: "RAD-NKV", utrosak: "0.50" },
    ],
  },
  {
    sifra: "ZID-02",
    naziv: "Zidanje termoblokom 25cm (fasadni zid)",
    jedinica: "m2",
    grupaRadova: GRUPA.ZIDARSKI,
    stavke: [
      { resursSifra: "MAT-BLOK-TERMO", utrosak: "10.50" },
      { resursSifra: "MAT-MALTER-ZIDANJE", utrosak: "15.00" },
      { resursSifra: "RAD-KV", utrosak: "1.10" },
      { resursSifra: "RAD-NKV", utrosak: "0.60" },
    ],
  },
  {
    sifra: "ZID-03",
    naziv: "Zidanje pregradnih zidova blokom 10cm",
    jedinica: "m2",
    grupaRadova: GRUPA.ZIDARSKI,
    stavke: [
      { resursSifra: "MAT-BLOK-PREGRADNI", utrosak: "12.50" },
      { resursSifra: "MAT-MALTER-ZIDANJE", utrosak: "8.00" },
      { resursSifra: "RAD-KV", utrosak: "0.60" },
      { resursSifra: "RAD-NKV", utrosak: "0.30" },
    ],
  },
  {
    sifra: "ZID-04",
    naziv: "Izrada armirano-betonskog serklaža",
    jedinica: "m",
    grupaRadova: GRUPA.ZIDARSKI,
    stavke: [
      { resursSifra: "MAT-BETON-C25", utrosak: "0.06" },
      { resursSifra: "MAT-ARM-REBRASTA", utrosak: "4.00" },
      { resursSifra: "MAT-OPLATA", utrosak: "0.50" },
      { resursSifra: "RAD-KV", utrosak: "0.80" },
    ],
  },
  // Malterski radovi
  {
    sifra: "MAL-01",
    naziv: "Grubo malterisanje zidova produžnim malterom",
    jedinica: "m2",
    grupaRadova: GRUPA.MALTERSKI,
    stavke: [
      { resursSifra: "MAT-MALTER-GOTOV", utrosak: "25.00" },
      { resursSifra: "RAD-KV", utrosak: "0.50" },
      { resursSifra: "RAD-NKV", utrosak: "0.30" },
    ],
  },
  {
    sifra: "MAL-02",
    naziv: "Fino (glet) malterisanje zidova",
    jedinica: "m2",
    grupaRadova: GRUPA.MALTERSKI,
    stavke: [
      { resursSifra: "MAT-GLET-MASA", utrosak: "5.00" },
      { resursSifra: "RAD-KV", utrosak: "0.40" },
    ],
  },
  {
    sifra: "MAL-03",
    naziv: "Malterisanje plafona",
    jedinica: "m2",
    grupaRadova: GRUPA.MALTERSKI,
    stavke: [
      { resursSifra: "MAT-MALTER-GOTOV", utrosak: "20.00" },
      { resursSifra: "RAD-KV", utrosak: "0.60" },
      { resursSifra: "RAD-NKV", utrosak: "0.30" },
      { resursSifra: "MAS-SKELA", utrosak: "0.20" },
    ],
  },
  {
    sifra: "MAL-04",
    naziv: "Izrada cementnog estriha (podloga za podove)",
    jedinica: "m2",
    grupaRadova: GRUPA.MALTERSKI,
    stavke: [
      { resursSifra: "MAT-CEMENT", utrosak: "5.00" },
      { resursSifra: "MAT-PIJESAK", utrosak: "0.04" },
      { resursSifra: "RAD-KV", utrosak: "0.30" },
      { resursSifra: "RAD-NKV", utrosak: "0.20" },
    ],
  },
  // Keramičarski radovi
  {
    sifra: "KER-01",
    naziv: "Postavljanje keramičkih pločica na zidove",
    jedinica: "m2",
    grupaRadova: GRUPA.KERAMICARSKI,
    stavke: [
      { resursSifra: "MAT-KERAMIKA", utrosak: "1.05" },
      { resursSifra: "MAT-LIJEPILO-KER", utrosak: "5.00" },
      { resursSifra: "MAT-FUGA", utrosak: "0.50" },
      { resursSifra: "RAD-KERAMICAR", utrosak: "0.80" },
    ],
  },
  {
    sifra: "KER-02",
    naziv: "Postavljanje keramičkih pločica na podove",
    jedinica: "m2",
    grupaRadova: GRUPA.KERAMICARSKI,
    stavke: [
      { resursSifra: "MAT-KERAMIKA", utrosak: "1.05" },
      { resursSifra: "MAT-LIJEPILO-KER", utrosak: "6.00" },
      { resursSifra: "MAT-FUGA", utrosak: "0.50" },
      { resursSifra: "RAD-KERAMICAR", utrosak: "0.90" },
    ],
  },
  {
    sifra: "KER-03",
    naziv: "Postavljanje gres pločica u vanjskom prostoru",
    jedinica: "m2",
    grupaRadova: GRUPA.KERAMICARSKI,
    stavke: [
      { resursSifra: "MAT-GRES", utrosak: "1.08" },
      { resursSifra: "MAT-LIJEPILO-KER", utrosak: "6.50" },
      { resursSifra: "MAT-FUGA", utrosak: "0.60" },
      { resursSifra: "RAD-KERAMICAR", utrosak: "1.00" },
    ],
  },
  // Hidroizolacija
  {
    sifra: "HI-01",
    naziv: "Hidroizolacija temelja bitumenskom trakom",
    jedinica: "m2",
    grupaRadova: GRUPA.HIDROIZOLACIJA,
    stavke: [
      { resursSifra: "MAT-HIDROIZOL-TRAKA", utrosak: "1.10" },
      { resursSifra: "RAD-IZOLATER", utrosak: "0.30" },
    ],
  },
  {
    sifra: "HI-02",
    naziv: "Hidroizolacija ravnog krova (dvoslojna)",
    jedinica: "m2",
    grupaRadova: GRUPA.HIDROIZOLACIJA,
    stavke: [
      { resursSifra: "MAT-HIDROIZOL-TRAKA", utrosak: "2.20" },
      { resursSifra: "RAD-IZOLATER", utrosak: "0.40" },
      { resursSifra: "MAS-PLAMENIK", utrosak: "0.10" },
    ],
  },
  {
    sifra: "HI-03",
    naziv: "Hidroizolacioni premaz mokrih čvorova (kupatila)",
    jedinica: "m2",
    grupaRadova: GRUPA.HIDROIZOLACIJA,
    stavke: [
      { resursSifra: "MAT-HIDROIZOL-PREMAZ", utrosak: "1.50" },
      { resursSifra: "RAD-IZOLATER", utrosak: "0.25" },
    ],
  },
  {
    sifra: "HI-04",
    naziv: "Hidroizolacija podzemnih zidova (premaz + traka)",
    jedinica: "m2",
    grupaRadova: GRUPA.HIDROIZOLACIJA,
    stavke: [
      { resursSifra: "MAT-HIDROIZOL-PREMAZ", utrosak: "1.00" },
      { resursSifra: "MAT-HIDROIZOL-TRAKA", utrosak: "1.10" },
      { resursSifra: "RAD-IZOLATER", utrosak: "0.35" },
    ],
  },
];

async function main() {
  console.log(`Seedujem ${resursi.length} resursa...`);
  const resursIdBySifra = new Map<string, string>();
  for (const r of resursi) {
    const saved = await prisma.resurs.upsert({
      where: { sifra: r.sifra },
      update: { naziv: r.naziv, jedinica: r.jedinica, cijena: r.cijena, tip: r.tip },
      create: r,
    });
    resursIdBySifra.set(r.sifra, saved.id);
  }

  console.log(`Seedujem ${normativi.length} normativa...`);
  const normativIdBySifra = new Map<string, string>();
  for (const n of normativi) {
    const saved = await prisma.normativ.upsert({
      where: { sifra: n.sifra },
      update: { naziv: n.naziv, opis: n.opis, jedinica: n.jedinica, grupaRadova: n.grupaRadova },
      create: {
        sifra: n.sifra,
        naziv: n.naziv,
        opis: n.opis,
        jedinica: n.jedinica,
        grupaRadova: n.grupaRadova,
      },
    });
    normativIdBySifra.set(n.sifra, saved.id);

    for (const s of n.stavke) {
      const resursId = resursIdBySifra.get(s.resursSifra);
      if (!resursId) {
        throw new Error(`Nepoznat resurs: ${s.resursSifra}`);
      }
      await prisma.stavkaNormativa.upsert({
        where: { normativId_resursId: { normativId: saved.id, resursId } },
        update: { utrosak: s.utrosak },
        create: { normativId: saved.id, resursId, utrosak: s.utrosak },
      });
    }
  }

  console.log("Seedujem primjer predračuna...");
  const koeficijent = new Decimal("1.075");

  function analizaZaNormativ(sifra: string) {
    const n = normativi.find((x) => x.sifra === sifra);
    if (!n) throw new Error(`Nepoznat normativ: ${sifra}`);
    const utrosciResursa = n.stavke.map((s) => {
      const resurs = resursi.find((r) => r.sifra === s.resursSifra)!;
      return { tip: resurs.tip, utrosak: s.utrosak, cijena: resurs.cijena };
    });
    return obracun.izracunajAnalizuCijene(utrosciResursa, koeficijent);
  }

  const stavkePredracuna = [
    { sifra: "ZR-01", kolicina: "120" },
    { sifra: "BR-01", kolicina: "18" },
    { sifra: "AR-01", kolicina: "950" },
    { sifra: "ZID-02", kolicina: "85" },
    { sifra: "MAL-01", kolicina: "160" },
    { sifra: "KER-02", kolicina: "40" },
    { sifra: "HI-03", kolicina: "12" },
  ];

  const predracun = await prisma.predracun.upsert({
    where: { broj: "PR-2026-001" },
    update: {},
    create: {
      broj: "PR-2026-001",
      nazivObjekta: "Stambeni objekat - Faza I",
      investitor: 'Investitor d.o.o. Sarajevo',
      datum: new Date("2026-01-15"),
      koeficijent: koeficijent.toString(),
      status: "NACRT",
    },
  });

  const postojeceStavke = await prisma.stavkaPredracuna.count({ where: { predracunId: predracun.id } });
  if (postojeceStavke === 0) {
    let rb = 1;
    for (const s of stavkePredracuna) {
      const n = normativi.find((x) => x.sifra === s.sifra)!;
      const normativId = normativIdBySifra.get(s.sifra)!;
      const analiza = analizaZaNormativ(s.sifra);
      const kolicina = new Decimal(s.kolicina);
      const ukupno = obracun.izracunajUkupnoStavke(kolicina.toString(), analiza.jedinicnaCijena);
      await prisma.stavkaPredracuna.create({
        data: {
          predracunId: predracun.id,
          normativId,
          rb: rb++,
          sifra: n.sifra,
          opis: n.naziv,
          jedinica: n.jedinica,
          grupaRadova: n.grupaRadova,
          kolicina: kolicina.toString(),
          jedinicnaCijena: analiza.jedinicnaCijena,
          ukupno,
          koeficijent: koeficijent.toString(),
          trosakMaterijal: analiza.materijal,
          trosakRad: analiza.rad,
          trosakMasine: analiza.masine,
          rucnaStavka: false,
        },
      });
    }
  }

  console.log("Seedujem demo zaposlenika...");
  const demoLozinka = process.env.DEMO_ZAPOSLENIK_LOZINKA || "demo12345";
  await prisma.zaposlenik.upsert({
    where: { email: "zaposlenik@firma.ba" },
    update: {},
    create: {
      email: "zaposlenik@firma.ba",
      lozinkaHash: await bcrypt.hash(demoLozinka, 10),
      ime: "Demo Zaposlenik",
    },
  });
  console.log(`   -> prijava: zaposlenik@firma.ba / ${demoLozinka} (DEMO - promijeniti u produkciji)`);

  console.log("Seedujem demo članke (Korisne informacije)...");
  const demoClanci = [
    {
      naslov: "Kako pročitati predračun prije potpisivanja ugovora",
      kategorija: "Osnove",
      sadrzaj:
        "DEMO sadržaj - ovdje će doći stvarni tekst iz literature. Predračun sadrži pozicije, " +
        "jedinice mjere, količine i jedinične cijene - uporedite ih sa vlastitom procjenom prije " +
        "potpisivanja ugovora sa izvođačem.",
    },
    {
      naslov: "Šta je građevinska knjiga i zašto je važna",
      kategorija: "Tokom gradnje",
      sadrzaj:
        "DEMO sadržaj - ovdje će doći stvarni tekst iz literature. Građevinska knjiga bilježi " +
        "stvarno izvedene količine radova i osnova je za privremene i okončanu situaciju.",
    },
    {
      naslov: "Na šta obratiti pažnju kod avansa i garancije",
      kategorija: "Ugovaranje",
      sadrzaj:
        "DEMO sadržaj - ovdje će doći stvarni tekst iz literature. Avans se obično kreće do 30%, " +
        "a zadržana garancija 5-10% - provjerite kako su definisani u ponudi izvođača.",
    },
  ];
  for (const c of demoClanci) {
    const postojeci = await prisma.clanak.findFirst({ where: { naslov: c.naslov } });
    if (!postojeci) {
      await prisma.clanak.create({ data: { ...c, objavljen: true } });
    }
  }

  console.log("Seed završen.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
