import { ArrowLeft, FileText, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDatum, formatKM } from "@/lib/format";
import { api } from "@/api/client";
import { useSituacijeQuery } from "@/hooks/useSituacije";
import { useRacuniMutations, useRacuniQuery } from "@/hooks/useRacuni";
import type { PredracunDto, StatusRacuna } from "@/api/types";

// Tab "Računi": gore su situacije koje još nemaju račun (dugme "Izdaj račun"),
// dole tabela izdatih računa. Status plaćanja se mijenja padajućim izbornikom,
// a PDF računa se preuzima linkom.

interface RacuniViewProps {
  predracun: PredracunDto;
  onNazad: () => void;
}

const NAZIV_STATUSA: Record<StatusRacuna, string> = {
  NEPLACEN: "Neplaćen",
  DJELIMICNO_PLACEN: "Djelimično plaćen",
  PLACEN: "Plaćen",
};

const BOJA_STATUSA: Record<StatusRacuna, string> = {
  NEPLACEN: "bg-amber-100 text-amber-800",
  DJELIMICNO_PLACEN: "bg-blue-100 text-blue-800",
  PLACEN: "bg-green-100 text-green-800",
};

export function RacuniView({ predracun, onNazad }: RacuniViewProps) {
  const { data: situacije, isLoading: ucitavanjeSituacija } = useSituacijeQuery(predracun.id);
  const { data: racuni, isLoading: ucitavanjeRacuna } = useRacuniQuery(predracun.id);
  const { create, update } = useRacuniMutations(predracun.id);

  // Situacije za koje još nije izdat račun (one kojima nijedan račun ne odgovara).
  const situacijeBezRacuna = (situacije ?? []).filter(
    (s) => !racuni?.some((r) => r.situacijaId === s.id),
  );
  const ucitavanje = ucitavanjeSituacija || ucitavanjeRacuna;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onNazad}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Nazad na predračun
        </Button>
        <h2 className="text-lg font-semibold">Računi - {predracun.broj}</h2>
      </div>

      {ucitavanje && (
        <div className="space-y-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      )}

      {!ucitavanje && situacijeBezRacuna.length > 0 && (
        <div className="rounded-lg border bg-card p-4">
          <h3 className="mb-2 text-sm font-semibold text-muted-foreground">Situacije bez izdatog računa</h3>
          <div className="space-y-2">
            {situacijeBezRacuna.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-md border px-3 py-2">
                <span className="text-sm">
                  Situacija #{s.broj} ({s.tip === "OKONCANA" ? "Okončana" : "Privremena"}) -{" "}
                  <span className="font-medium tabular-nums">{formatKM(s.zaIsplatu)}</span>
                </span>
                <Button
                  size="sm"
                  onClick={() => create.mutate({ situacijaId: s.id, data: {} })}
                  disabled={create.isPending}
                >
                  <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                  Izdaj račun
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {!ucitavanje && (situacije ?? []).length === 0 && (
        <div className="rounded-lg border bg-card p-10 text-center text-sm text-muted-foreground">
          Još nema situacija za ovaj predračun - računi se izdaju na osnovu situacije.
        </div>
      )}

      {!ucitavanje && racuni && racuni.length > 0 && (
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Broj</TableHead>
                <TableHead>Osnov</TableHead>
                <TableHead>Datum</TableHead>
                <TableHead>Rok plaćanja</TableHead>
                <TableHead className="text-right">Iznos</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Akcije</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {racuni.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-mono text-xs font-semibold text-primary">{r.broj}</TableCell>
                  <TableCell className="text-muted-foreground">Situacija #{r.brojSituacije}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDatum(r.datum)}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {r.rokPlacanja ? formatDatum(r.rokPlacanja) : "—"}
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{formatKM(r.iznos)}</TableCell>
                  <TableCell>
                    <select
                      value={r.status}
                      onChange={(e) =>
                        update.mutate({ id: r.id, data: { status: e.target.value as StatusRacuna } })
                      }
                      className={`rounded-md border-0 px-2 py-1 text-xs font-semibold ${BOJA_STATUSA[r.status]}`}
                    >
                      {(Object.keys(NAZIV_STATUSA) as StatusRacuna[]).map((status) => (
                        <option key={status} value={status}>
                          {NAZIV_STATUSA[status]}
                        </option>
                      ))}
                    </select>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Izvoz PDF za račun ${r.broj}`} asChild>
                      <a href={api.racuni.exportPdfUrl(r.id)} target="_blank" rel="noopener noreferrer">
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
