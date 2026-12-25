import { AlertTriangle } from "lucide-react";
import { useResursiQuery } from "@/hooks/useResursi";

// Upozorenje ako cijene resursa dugo nisu ažurirane (prag u danima).
const ZASTARJELO_DANA = 180;

// Je li datum zadnjeg ažuriranja stariji od praga? (razlika u danima od danas)
function jeZastarjelo(datum: string): boolean {
  const dani = (Date.now() - new Date(datum).getTime()) / (1000 * 60 * 60 * 24);
  return dani > ZASTARJELO_DANA;
}

export function CijenaUpozorenje() {
  const { data: resursi } = useResursiQuery();
  // Prebroj koliko resursa ima zastarjelu cijenu.
  const broj = resursi?.filter((r) => jeZastarjelo(r.cijenaAzurirana)).length ?? 0;

  if (broj === 0) return null; // sve svježe - ne prikazuj ništa

  return (
    <div
      role="note"
      className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-900"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p>
        <strong>{broj}</strong> {broj === 1 ? "cijena resursa nije ažurirana" : "cijena resursa nije ažurirano"}{" "}
        preko {ZASTARJELO_DANA} dana. Otvorite <strong>Cijene</strong> u panelu normativa (lijevo) da ih
        provjerite.
      </p>
    </div>
  );
}
