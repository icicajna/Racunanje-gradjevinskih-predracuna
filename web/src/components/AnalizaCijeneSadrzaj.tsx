import { formatKM, sentenceCase } from "@/lib/format";
import type { StavkaPredracunaDto } from "@/api/types";

// Raščlana (analiza) jedinične cijene za jednu stavku: koliko otpada na materijal,
// rad i mašine, direktni trošak, koeficijent režije i dobiti i konačna jedinična
// cijena. Za ručne stavke (bez raščlane) pokazuje samo unesenu cijenu.
// Izdvojeno kao zaseban prikaz da bi se moglo koristiti unutar popovera na klik
// na cijenu u tabeli (ranije bočni panel "Analiza cijene").

// Jedan red: oznaka (sitno, sivo) iznad vrijednosti; "naglasena" za zbirove.
function Red({ oznaka, vrijednost, naglasena }: { oznaka: string; vrijednost: string; naglasena?: boolean }) {
  return (
    <div className={`py-1.5 ${naglasena ? "font-semibold" : ""}`}>
      <div className={naglasena ? "" : "text-muted-foreground"}>{oznaka}</div>
      <div className="tabular-nums">{vrijednost}</div>
    </div>
  );
}

export function AnalizaCijeneSadrzaj({ stavka }: { stavka: StavkaPredracunaDto }) {
  // Ručna stavka: nema raščlane po resursima, samo direktno unesena cijena.
  if (!stavka.analiza) {
    return (
      <div className="space-y-2 text-sm">
        <p className="text-muted-foreground">
          Ovo je ručna stavka - jedinična cijena je unesena direktno, bez raščlane po resursima.
        </p>
        <div className="border-t pt-2">
          <Red oznaka="Jedinična cijena" vrijednost={formatKM(stavka.jedinicnaCijena)} naglasena />
        </div>
      </div>
    );
  }

  // Normativna stavka: puna raščlana.
  return (
    <div className="divide-y text-sm">
      <div className="pb-2">
        <p className="font-medium">{stavka.sifra}</p>
        {/* Poglavlje (kraći, čitljiviji naziv), a ako ga nema - puni opis. */}
        <p className="text-muted-foreground">
          {stavka.poglavlje ? sentenceCase(stavka.poglavlje) : stavka.opis}
        </p>
      </div>
      <div>
        <Red oznaka="Materijal" vrijednost={formatKM(stavka.analiza.materijal)} />
        <Red oznaka="Rad" vrijednost={formatKM(stavka.analiza.rad)} />
        <Red oznaka="Mašine" vrijednost={formatKM(stavka.analiza.masine)} />
      </div>
      <div>
        <Red oznaka="Direktni trošak" vrijednost={formatKM(stavka.analiza.direktniTrosak)} naglasena />
        <Red oznaka="Koeficijent režije i dobiti" vrijednost={`× ${stavka.analiza.koeficijent}`} />
      </div>
      <div className="pt-2">
        <Red oznaka="Jedinična cijena" vrijednost={formatKM(stavka.analiza.jedinicnaCijena)} naglasena />
      </div>
    </div>
  );
}
