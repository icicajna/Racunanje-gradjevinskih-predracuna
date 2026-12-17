import { PrismaClient, TipResursa } from "@prisma/client";
import * as fs from "fs";
import * as path from "path";

/**
 * Jednokratni uvoz normativa iz Mongo exporta (Normativi.Normativi.json) u
 * lokalnu Postgres bazu. Spljošteni Mongo zapisi (jedan red = jedan resurs
 * unutar jedne pozicije) rasporede se u tri modela: Resurs, Normativ i
 * StavkaNormativa. Prije uvoza se brišu DEMO podaci (demo=true).
 *
 * Pokretanje (iz foldera api/):
 *   npx ts-node prisma/import-normativi.ts [putanja_do_json]
 * Podrazumijevana putanja: ../Normativi.Normativi.json
 */

const prisma = new PrismaClient();

// --- oštećeni nazivi vrsta radova (velika slova) -> ispravni -------------
const VRSTA_RADA_FIX: Record<string, string> = {
  "ARMIRAKI RADOVI": "ARMIRAČKI RADOVI",
  "ZAVR`NI RADOVI": "ZAVRŠNI RADOVI",
  "MA`INSKE INSTALACIJE": "MAŠINSKE INSTALACIJE",
};

// --- tip resursa iz "vrstaArtikla" --------------------------------------
function mapTip(vrstaArtikla: string): TipResursa {
  const v = (vrstaArtikla || "").trim().toLowerCase();
  if (v.startsWith("rad")) return "RAD";
  if (v.startsWith("maš") || v.startsWith("mas")) return "MASINA";
  return "MATERIJAL";
}

// --- parsiranje decimalnog broja iz stringa tipa "1.234,56" / "245,00" --
function parseBroj(s: string): string {
  if (s == null) return "0";
  let t = String(s).trim().replace(/\s/g, "");
  if (t === "") return "0";
  const imaTacku = t.includes(".");
  const imaZarez = t.includes(",");
  if (imaTacku && imaZarez) {
    // tačka = hiljade, zarez = decimala
    t = t.replace(/\./g, "").replace(",", ".");
  } else if (imaZarez) {
    t = t.replace(",", ".");
  }
  const n = Number(t);
  return Number.isFinite(n) ? t : "0";
}

function pad(n: number, w: number): string {
  return String(n).padStart(w, "0");
}

type Row = {
  vrstaRada: string;
  poglavlje: string;
  grupe: string;
  operacija: string;
  artikal: string;
  vrstaArtikla: string;
  jedinicnaMjera: string;
  jedinicnaCijena: string;
  normativ: string;
};

async function main() {
  const jsonPath =
    process.argv[2] || path.resolve(__dirname, "..", "..", "Normativi.Normativi.json");
  console.log("Čitam:", jsonPath);
  const data: Row[] = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  console.log("Redova u exportu:", data.length);

  // 1) sakupi jedinstvene resurse i normative -----------------------------
  type ResursTmp = { id: string; tip: TipResursa; naziv: string; jedinica: string; cijena: string };
  type NormativTmp = {
    id: string;
    naziv: string;
    opis: string;
    grupaRadova: string;
    poglavlje: string;
    grupe: string;
  };

  const resursi = new Map<string, ResursTmp>();
  const normativi = new Map<string, NormativTmp>();
  const stavke = new Map<string, { normativId: string; resursId: string; utrosak: string }>();

  let konfliktCijena = 0;
  let preskocenih = 0;

  for (const r of data) {
    const artikal = (r.artikal || "").trim();
    const jedinica = (r.jedinicnaMjera || "").trim();
    if (!artikal) {
      preskocenih++;
      continue;
    }
    const tip = mapTip(r.vrstaArtikla);
    const grupaRadova = VRSTA_RADA_FIX[r.vrstaRada] || r.vrstaRada || "OSTALO";

    // resurs
    const rKey = `${tip}|${artikal}|${jedinica}`;
    if (!resursi.has(rKey)) {
      resursi.set(rKey, {
        id: "R-" + pad(resursi.size + 1, 6),
        tip,
        naziv: artikal,
        jedinica: jedinica || "kom",
        cijena: parseBroj(r.jedinicnaCijena),
      });
    } else {
      const post = resursi.get(rKey)!;
      const nova = parseBroj(r.jedinicnaCijena);
      if (post.cijena !== nova) konfliktCijena++; // zadržavamo prvu
    }
    const resursId = resursi.get(rKey)!.id;

    // normativ (pozicija)
    const nKey = `${r.poglavlje}|${r.grupe}|${r.operacija}`;
    if (!normativi.has(nKey)) {
      const poglavlje = (r.poglavlje || "").trim();
      const grupe = (r.grupe || "").trim();
      const naziv = (r.operacija || grupe || poglavlje || "Nepoznata pozicija").trim();
      const opisDio = [poglavlje, grupe].filter(Boolean);
      normativi.set(nKey, {
        id: "N-" + pad(normativi.size + 1, 6),
        naziv,
        opis: opisDio.join(" / ") || (null as unknown as string),
        grupaRadova,
        poglavlje,
        grupe,
      });
    }
    const normativId = normativi.get(nKey)!.id;

    // stavka (veza) - dedup po (normativ, resurs); zadržavamo prvu
    const sKey = `${normativId}|${resursId}`;
    if (!stavke.has(sKey)) {
      stavke.set(sKey, { normativId, resursId, utrosak: parseBroj(r.normativ) });
    }
  }

  console.log(
    `Jedinstveno -> resursi: ${resursi.size}, normativi: ${normativi.size}, stavke: ${stavke.size}`,
  );
  console.log(`Preskočeno redova bez artikla: ${preskocenih}; konflikata cijene: ${konfliktCijena}`);

  // 2) očisti postojeće normative/resurse (demo + ranije uvezeno) ----------
  // Puni re-import: brišemo sve da bi se ažurirale i nove kolone (poglavlje,
  // grupe). StavkaPredracuna.normativId ide na NULL (onDelete: SetNull).
  console.log("Čistim postojeće normative/resurse/stavke...");
  await prisma.stavkaNormativa.deleteMany({});
  await prisma.normativ.deleteMany({});
  await prisma.resurs.deleteMany({});

  // 3) upis u bazu (createMany u serijama) --------------------------------
  const now = new Date();
  const CHUNK = 5000;
  async function createMany<T>(label: string, items: T[], fn: (batch: T[]) => Promise<unknown>) {
    for (let i = 0; i < items.length; i += CHUNK) {
      await fn(items.slice(i, i + CHUNK));
      process.stdout.write(`  ${label}: ${Math.min(i + CHUNK, items.length)}/${items.length}\r`);
    }
    process.stdout.write("\n");
  }

  const resursiArr = [...resursi.values()];
  await createMany("resursi", resursiArr, (batch) =>
    prisma.resurs.createMany({
      data: batch.map((r) => ({
        id: r.id,
        tip: r.tip,
        sifra: r.id,
        naziv: r.naziv,
        jedinica: r.jedinica,
        cijena: r.cijena,
        cijenaAzurirana: now,
        izvorCijene: "KALKULANT-4 (import)",
        demo: false,
      })),
      skipDuplicates: true,
    }),
  );

  const normativiArr = [...normativi.values()];
  await createMany("normativi", normativiArr, (batch) =>
    prisma.normativ.createMany({
      data: batch.map((n) => ({
        id: n.id,
        sifra: n.id,
        naziv: n.naziv,
        opis: n.opis,
        jedinica: "jed.", // placeholder - jedinica pozicije nije postojala u exportu
        grupaRadova: n.grupaRadova,
        poglavlje: n.poglavlje || null,
        grupe: n.grupe || null,
        demo: false,
      })),
      skipDuplicates: true,
    }),
  );

  const stavkeArr = [...stavke.values()];
  await createMany("stavke", stavkeArr, (batch) =>
    prisma.stavkaNormativa.createMany({
      data: batch.map((s) => ({
        normativId: s.normativId,
        resursId: s.resursId,
        utrosak: s.utrosak,
      })),
      skipDuplicates: true,
    }),
  );

  // 4) provjera ------------------------------------------------------------
  const [brR, brN, brS] = await Promise.all([
    prisma.resurs.count({ where: { demo: false } }),
    prisma.normativ.count({ where: { demo: false } }),
    prisma.stavkaNormativa.count(),
  ]);
  console.log(`\nU bazi (demo=false) -> resursi: ${brR}, normativi: ${brN}, stavke: ${brS}`);
  console.log("Gotovo.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
