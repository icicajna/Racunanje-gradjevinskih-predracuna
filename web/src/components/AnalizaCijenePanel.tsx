import { Calculator } from "lucide-react";
import { formatKM, sentenceCase } from "@/lib/format";
import type { StavkaPredracunaDto } from "@/api/types";

// Bočni panel koji za IZABRANU stavku pokazuje raščlanu cijene: koliko otpada
// na materijal, rad i mašine, direktni trošak, koeficijent i konačnu jediničnu
// cijenu. Za ručne stavke (bez raščlane) pokazuje samo unesenu cijenu.

interface AnalizaCijenePanelProps {
  stavka: StavkaPredracunaDto | null; // null = ništa nije izabrano
}

// Jedan red panela: oznaka (sitno, sivo) iznad vrijednosti; "naglasena" za zbirove.
function Red({ oznaka, vrijednost, naglasena }: { oznaka: string; vrijednost: string; naglasena?: boolean }) {
  return (
    <div className={`py-1.5 ${naglasena ? "font-semibold" : ""}`}>
      <div className={naglasena ? "" : "text-muted-foreground"}>{oznaka}</div>
      <div className="tabular-nums">{vrijednost}</div>
    </div>
  );
}

export function AnalizaCijenePanel({ stavka }: AnalizaCijenePanelProps) {
  return (
    <aside
      className="w-full shrink-0 rounded-lg border bg-card p-3 lg:sticky lg:top-6 lg:w-32"
      aria-label="Analiza cijene izabrane pozicije"
    >
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
        <Calculator className="h-4 w-4 text-primary" aria-hidden="true" />
        Analiza cijene
      </div>

      {/* Tri moguća stanja: ništa izabrano / izabrana ručna stavka / izabrana normativna. */}
      {!stavka && (
        <p className="text-sm text-muted-foreground">
          Izaberite poziciju u tabeli da biste vidjeli raščlanu cijene po materijalu, radu i mašinama.
        </p>
      )}

      {stavka && !stavka.analiza && (
        <div className="space-y-2 text-sm">
          <p className="text-muted-foreground">
            Ovo je ručna stavka - jedinična cijena je unesena direktno, bez raščlane po resursima.
          </p>
          <div className="border-t pt-2">
            <Red oznaka="Jedinična cijena" vrijednost={formatKM(stavka.jedinicnaCijena)} naglasena />
          </div>
        </div>
      )}

      {stavka?.analiza && (
        <div className="divide-y text-sm">
          <div className="pb-2">
            <p className="font-medium">{stavka.sifra}</p>
            {/* Prikaži poglavlje (kraći, čitljiviji naziv), a ako ga nema - puni opis. */}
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
      )}
    </aside>
  );
}
