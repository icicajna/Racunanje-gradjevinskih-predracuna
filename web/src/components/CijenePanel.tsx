import { useRef, useState } from "react";
import { AlertTriangle, DollarSign, Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { formatDatum, formatKM } from "@/lib/format";
import { api } from "@/api/client";
import { useResursiMutations, useResursiQuery } from "@/hooks/useResursi";
import type { ResursDto } from "@/api/types";

const ZASTARJELO_DANA = 180;

function jeZastarjelo(datum: string): boolean {
  const dani = (Date.now() - new Date(datum).getTime()) / (1000 * 60 * 60 * 24);
  return dani > ZASTARJELO_DANA;
}

const NAZIV_TIPA: Record<ResursDto["tip"], string> = {
  MATERIJAL: "Materijal",
  RAD: "Rad",
  MASINA: "Mašina",
};

// Dijalog "Cijene resursa": tabela svih resursa s cijenama. Omogućava izmjenu
// cijene u mjestu (osim u readOnly/javnom modu), preuzimanje cjenovnika u Excel
// i uvoz izmijenjenog cjenovnika iz fajla. Žuto ističe zastarjele cijene.

interface CijenePanelProps {
  /** Javni (bez prijave) prikaz - samo čitanje, bez izmjene/uvoza cijena. */
  readOnly?: boolean;
}

export function CijenePanel({ readOnly = false }: CijenePanelProps) {
  const [open, setOpen] = useState(false);
  const { data: resursi, isLoading } = useResursiQuery();
  const { updateCijena, uvozCijena } = useResursiMutations();
  // Privremene vrijednosti cijena dok korisnik kuca (prije slanja na server).
  const [lokalneCijene, setLokalneCijene] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Potvrdi izmjenu cijene jednog resursa: pošalji samo ako se promijenila.
  function commit(r: ResursDto) {
    const vrijednost = lokalneCijene[r.id];
    if (vrijednost !== undefined && vrijednost !== "" && vrijednost !== r.cijena) {
      updateCijena.mutate({ id: r.id, data: { cijena: vrijednost } });
    }
    setLokalneCijene((prev) => {
      const next = { ...prev };
      delete next[r.id];
      return next;
    });
  }

  // Uvoz: uzmi izabrani fajl i pošalji ga; resetuj input da se isti fajl može
  // izabrati ponovo ako zatreba.
  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const fajl = e.target.files?.[0];
    if (fajl) uvozCijena.mutate(fajl);
    e.target.value = "";
  }

  const brojZastarjelih = resursi?.filter((r) => jeZastarjelo(r.cijenaAzurirana)).length ?? 0;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)} aria-label="Otvori cijene resursa">
        <DollarSign className="h-4 w-4" aria-hidden="true" />
        Cijene
      </Button>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Cijene resursa</DialogTitle>
          <DialogDescription>
            {readOnly
              ? "Prosječne cijene materijala, rada i mašina - za orijentaciju pri izradi vlastite procjene."
              : 'Izmijenite cijenu direktno u tabeli - primjenjuje se odmah na sve pozicije "u izradi" koje koriste taj resurs. Izdati predračuni se ne mijenjaju.'}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <a href={api.exportResursiUrl()}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Preuzmi cjenovnik (Excel)
              </a>
            </Button>
            {!readOnly && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uvozCijena.isPending}
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  {uvozCijena.isPending ? "Uvoz u toku…" : "Uvoz cjenovnika"}
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.csv"
                  className="hidden"
                  onChange={handleFileChange}
                  aria-label="Uvoz cjenovnika iz fajla"
                />
              </>
            )}
          </div>
          {brojZastarjelih > 0 && (
            <span className="flex items-center gap-1.5 text-sm text-amber-700">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              {brojZastarjelih} {brojZastarjelih === 1 ? "cijena nije ažurirana" : "cijena nije ažurirano"}{" "}
              preko {ZASTARJELO_DANA} dana
            </span>
          )}
        </div>

        <div className="max-h-[60vh] overflow-y-auto">
          {isLoading ? (
            <div className="space-y-2 p-2">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Šifra</TableHead>
                  <TableHead>Naziv</TableHead>
                  <TableHead>Tip</TableHead>
                  <TableHead>JM</TableHead>
                  <TableHead className="text-right">Cijena</TableHead>
                  <TableHead>Ažurirano</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {resursi?.map((r) => {
                  const zastarjelo = jeZastarjelo(r.cijenaAzurirana);
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="font-mono text-xs">{r.sifra}</TableCell>
                      <TableCell>{r.naziv}</TableCell>
                      <TableCell className="text-muted-foreground">{NAZIV_TIPA[r.tip]}</TableCell>
                      <TableCell className="text-muted-foreground">{r.jedinica}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {readOnly ? (
                          formatKM(r.cijena)
                        ) : (
                          <>
                            <label className="sr-only" htmlFor={`cijena-${r.id}`}>
                              Cijena za {r.naziv}
                            </label>
                            <input
                              id={`cijena-${r.id}`}
                              className="celija-input"
                              type="text"
                              inputMode="decimal"
                              value={lokalneCijene[r.id] ?? r.cijena}
                              onChange={(e) =>
                                setLokalneCijene((prev) => ({ ...prev, [r.id]: e.target.value }))
                              }
                              onBlur={() => commit(r)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  (e.target as HTMLInputElement).blur();
                                }
                              }}
                            />
                          </>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className={cn("text-sm", zastarjelo && "font-medium text-amber-700")}>
                          {formatDatum(r.cijenaAzurirana)}
                          {zastarjelo && " · zastarjelo"}
                        </span>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
