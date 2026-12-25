import { AlertTriangle } from "lucide-react";

// Žuto upozorenje da su cijene/utrošci u bazi probni (demo) podaci. Prikazuje
// se gdje korisnik radi s normativima da ih ne shvati kao zvanične.
export function DemoBanner() {
  return (
    <div
      role="note"
      className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-900"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p>
        <strong>DEMO normativi.</strong> Cijene i utrošci resursa u ovoj bazi su probni podaci - provjerite ih
        prije stvarne upotrebe.
      </p>
    </div>
  );
}
