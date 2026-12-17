import { PrismaClient, TipResursa } from "@prisma/client";
import * as fs from "fs";
import * as path from "path";

/**
 * Tačan uvoz normativa iz originalne Access baze KALKULANT-4 (rpc.mdb),
 * preko JSON izvoza 6 tabela (vidi scratchpad/mdb-izvoz.ps1). Za razliku od
 * ranijeg uvoza iz Mongo exporta, ovdje svaka pozicija ima pravi ID
 * (tblOperacije), pa se različite pozicije sa istim tekstom NE spajaju, a
 * jedinica mjere pozicije dolazi iz baze (tblOperacije.IdJediniceMjere).
 *
 * Pokretanje (iz api/):
 *   npx ts-node prisma/import-iz-accessa.ts [folder_sa_json_izvozom]
 */

const prisma = new PrismaClient();

type VrstaRada = { ID: number; Naziv: string };
type Poglavlje = { ID: number; IDVrstaRada: number; Naziv: string };
type Grupa = { ID: number; IDPoglavlja: number; Naziv: string };
type Operacija = { ID: number; IdGrupa: number; Naziv: string; IdJediniceMjere: string | null };
type Cjenovnik = {
  ID: number;
  IdVrstaArtikla: string;
  Naziv: string;
  Cijena: number | null;
  idJedinicaMjere: string | null;
};
type NormativRed = { IDOperacija: number; IDcjenovnik: number; Kolicina: number | null };

function tipArtikla(id: string): TipResursa {
  const v = (id || "").trim().toUpperCase();
  if (v === "M") return "MATERIJAL";
  if (v === "R") return "RAD";
  return "MASINA"; // O/P/P.M/S - oprema, prijevoz, stroj (u ovoj bazi se u cjenovniku ne javljaju)
}

function ucitaj<T>(dir: string, naziv: string): T[] {
  return JSON.parse(fs.readFileSync(path.join(dir, `${naziv}.json`), "utf8"));
}

async function main() {
  const dir =
    process.argv[2] ||
    "C:/Users/Lenovo/AppData/Local/Temp/claude/s/421013256079/scratchpad/mdb-export";
  console.log("Čitam Access izvoz iz:", dir);

  const vrste = ucitaj<VrstaRada>(dir, "vrsteRada");
  const poglavlja = ucitaj<Poglavlje>(dir, "poglavlja");
  const grupe = ucitaj<Grupa>(dir, "grupe");
  const operacije = ucitaj<Operacija>(dir, "operacije");
  const cjenovnik = ucitaj<Cjenovnik>(dir, "cjenovnik");
  const normativi = ucitaj<NormativRed>(dir, "normativi");
  console.log(
    `Učitano: vrste=${vrste.length}, poglavlja=${poglavlja.length}, grupe=${grupe.length}, ` +
      `operacije=${operacije.length}, cjenovnik=${cjenovnik.length}, normativi=${normativi.length}`,
  );

  // Lookup mape za hijerarhiju
  const vrstaByeId = new Map(vrste.map((v) => [v.ID, v.Naziv]));
  const poglById = new Map(poglavlja.map((p) => [p.ID, p]));
  const grupaById = new Map(grupe.map((g) => [g.ID, g]));

  function hijerarhija(op: Operacija): { vrsta: string; poglavlje: string; grupa: string } {
    const g = grupaById.get(op.IdGrupa);
    const p = g ? poglById.get(g.IDPoglavlja) : undefined;
    const v = p ? vrstaByeId.get(p.IDVrstaRada) : undefined;
    return { vrsta: v ?? "OSTALO", poglavlje: p?.Naziv ?? "", grupa: g?.Naziv ?? "" };
  }

  // 1) RESURSI iz cjenovnika
  const resursiData = cjenovnik.map((c) => ({
    id: `C${c.ID}`,
    tip: tipArtikla(c.IdVrstaArtikla),
    sifra: `C-${c.ID}`,
    naziv: (c.Naziv || "").trim() || `Artikal ${c.ID}`,
    jedinica: (c.idJedinicaMjere || "").trim() || "kom",
    cijena: Number(c.Cijena ?? 0).toFixed(2),
  }));

  // 2) NORMATIVI (pozicije) iz operacija
  const normativiData = operacije.map((op) => {
    const h = hijerarhija(op);
    return {
      id: `O${op.ID}`,
      sifra: `O-${op.ID}`,
      naziv: (op.Naziv || "").trim() || `Pozicija ${op.ID}`,
      jedinica: (op.IdJediniceMjere || "").trim() || "kom",
      grupaRadova: h.vrsta,
      poglavlje: h.poglavlje || null,
      grupe: h.grupa || null,
    };
  });

  // 3) STAVKE iz normativa - sabiranje eventualnih duplih (operacija, cjenovnik)
  const stavkeMap = new Map<string, { normativId: string; resursId: string; utrosak: number }>();
  let spojenih = 0;
  for (const n of normativi) {
    const key = `O${n.IDOperacija}|C${n.IDcjenovnik}`;
    const kol = Number(n.Kolicina ?? 0);
    const post = stavkeMap.get(key);
    if (post) {
      post.utrosak += kol;
      spojenih++;
    } else {
      stavkeMap.set(key, {
        normativId: `O${n.IDOperacija}`,
        resursId: `C${n.IDcjenovnik}`,
        utrosak: kol,
      });
    }
  }
  const stavkeData = [...stavkeMap.values()].map((s) => ({
    normativId: s.normativId,
    resursId: s.resursId,
    utrosak: s.utrosak.toFixed(4),
  }));
  console.log(
    `Pripremljeno: resursi=${resursiData.length}, normativi=${normativiData.length}, ` +
      `stavke=${stavkeData.length} (sabrano duplih linija: ${spojenih})`,
  );

  // 4) Očisti staro
  console.log("Čistim postojeće normative/resurse/stavke...");
  await prisma.stavkaNormativa.deleteMany({});
  await prisma.normativ.deleteMany({});
  await prisma.resurs.deleteMany({});

  // 5) Upis u serijama
  const now = new Date();
  const CHUNK = 5000;
  async function upisi<T>(label: string, items: T[], fn: (b: T[]) => Promise<unknown>) {
    for (let i = 0; i < items.length; i += CHUNK) {
      await fn(items.slice(i, i + CHUNK));
      process.stdout.write(`  ${label}: ${Math.min(i + CHUNK, items.length)}/${items.length}\r`);
    }
    process.stdout.write("\n");
  }

  await upisi("resursi", resursiData, (b) =>
    prisma.resurs.createMany({
      data: b.map((r) => ({
        id: r.id,
        tip: r.tip,
        sifra: r.sifra,
        naziv: r.naziv,
        jedinica: r.jedinica,
        cijena: r.cijena,
        cijenaAzurirana: now,
        izvorCijene: "KALKULANT-4 (rpc.mdb)",
        demo: false,
      })),
      skipDuplicates: true,
    }),
  );

  await upisi("normativi", normativiData, (b) =>
    prisma.normativ.createMany({
      data: b.map((n) => ({
        id: n.id,
        sifra: n.sifra,
        naziv: n.naziv,
        jedinica: n.jedinica,
        grupaRadova: n.grupaRadova,
        poglavlje: n.poglavlje,
        grupe: n.grupe,
        demo: false,
      })),
      skipDuplicates: true,
    }),
  );

  await upisi("stavke", stavkeData, (b) =>
    prisma.stavkaNormativa.createMany({ data: b, skipDuplicates: true }),
  );

  // 6) Provjera: jedna poznata pozicija (O48859 = -nadstrešnice)
  const [brR, brN, brS] = await Promise.all([
    prisma.resurs.count(),
    prisma.normativ.count(),
    prisma.stavkaNormativa.count(),
  ]);
  console.log(`\nU bazi -> resursi: ${brR}, normativi: ${brN}, stavke: ${brS}`);

  const test = await prisma.normativ.findUnique({
    where: { id: "O48859" },
    include: { stavkeNormativa: { include: { resurs: true } } },
  });
  if (test) {
    let direktno = 0;
    for (const s of test.stavkeNormativa) {
      direktno += Number(s.utrosak) * Number(s.resurs.cijena);
    }
    console.log(
      `Test O48859 "${test.naziv}" (JM=${test.jedinica}, ${test.grupaRadova}): ` +
        `${test.stavkeNormativa.length} stavki, direktni trošak = ${direktno.toFixed(2)}`,
    );
  }
  console.log("Gotovo.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
