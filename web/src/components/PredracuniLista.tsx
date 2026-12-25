import { useState } from "react";
import { ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatDatum, formatKM } from "@/lib/format";
import { usePredracuniListaQuery } from "@/hooks/usePredracuniLista";
import type { FazaRealizacije, StatusPredracuna } from "@/api/types";

// Lista svih projekata (predračuna) s filterom po statusu. Klik na red otvara
// taj predračun (onOdaberi). Faza realizacije se prikazuje obojenom značkom.

interface PredracuniListaProps {
  onOdaberi: (id: string) => void; // poziva se s id-em izabranog projekta
}

// Dugmad filtera: Svi / U izradi / Izdati (status undefined = svi).
const FILTERI: { label: string; status?: StatusPredracuna }[] = [
  { label: "Svi" },
  { label: "U izradi", status: "NACRT" },
  { label: "Izdati", status: "IZDAT" },
];

// Prevod faze realizacije u čitljiv naziv za prikaz.
const NAZIV_FAZE: Record<FazaRealizacije, string> = {
  U_IZRADI: "U izradi",
  IZDATO: "Izdato",
  U_REALIZACIJI: "U realizaciji",
  ZAVRSENO: "Završeno",
};

// Boja značke po fazi (siva -> plava -> žuta -> zelena, kako projekat napreduje).
const BOJA_FAZE: Record<FazaRealizacije, string> = {
  U_IZRADI: "bg-secondary text-secondary-foreground",
  IZDATO: "bg-blue-100 text-blue-800",
  U_REALIZACIJI: "bg-amber-100 text-amber-800",
  ZAVRSENO: "bg-green-100 text-green-800",
};

export function PredracuniLista({ onOdaberi }: PredracuniListaProps) {
  const [filter, setFilter] = useState<StatusPredracuna | undefined>(undefined);
  const { data: predracuni, isLoading } = usePredracuniListaQuery(filter);

  return (
    <section className="rounded-lg border bg-card p-5" aria-label="Pregled projekata">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 className="text-lg font-semibold">Projekti</h2>
        </div>
        <div className="flex gap-1.5" role="group" aria-label="Filter po statusu">
          {FILTERI.map((f) => (
            <Button
              key={f.label}
              size="sm"
              variant={filter === f.status ? "default" : "outline"}
              onClick={() => setFilter(f.status)}
            >
              {f.label}
            </Button>
          ))}
        </div>
      </div>

      {isLoading && (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      )}

      {!isLoading && predracuni?.length === 0 && (
        <p className="py-8 text-center text-sm text-muted-foreground">Nema predračuna za ovaj filter.</p>
      )}

      {!isLoading && predracuni && predracuni.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Broj</TableHead>
              <TableHead>Naziv objekta</TableHead>
              <TableHead>Investitor</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Datum</TableHead>
              <TableHead className="text-right">Ukupno sa PDV-om</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {predracuni.map((p) => (
              <TableRow
                key={p.id}
                tabIndex={0}
                role="button"
                aria-label={`Otvori predračun ${p.broj}`}
                className="cursor-pointer"
                onClick={() => onOdaberi(p.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onOdaberi(p.id);
                  }
                }}
              >
                <TableCell className="font-mono text-xs font-semibold text-primary">{p.broj}</TableCell>
                <TableCell>{p.nazivObjekta || "—"}</TableCell>
                <TableCell className="text-muted-foreground">{p.investitor || "—"}</TableCell>
                <TableCell>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold",
                      BOJA_FAZE[p.fazaRealizacije],
                    )}
                  >
                    {NAZIV_FAZE[p.fazaRealizacije]}
                  </span>
                </TableCell>
                <TableCell className="text-muted-foreground">{formatDatum(p.datum)}</TableCell>
                <TableCell className={cn("text-right font-medium tabular-nums")}>
                  {formatKM(p.totals.ukupnoSaPdv)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
