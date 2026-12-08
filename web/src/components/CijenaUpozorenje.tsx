import { AlertTriangle } from "lucide-react";
import { useResursiQuery } from "@/hooks/useResursi";

const ZASTARJELO_DANA = 180;

function jeZastarjelo(datum: string): boolean {
  const dani = (Date.now() - new Date(datum).getTime()) / (1000 * 60 * 60 * 24);
  return dani > ZASTARJELO_DANA;
}

export function CijenaUpozorenje() {
  const { data: resursi } = useResursiQuery();
  const broj = resursi?.filter((r) => jeZastarjelo(r.cijenaAzurirana)).length ?? 0;

  if (broj === 0) return null;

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
