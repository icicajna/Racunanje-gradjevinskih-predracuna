import { Fragment, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { formatKM } from "@/lib/format";
import type { PredracunDto, StavkaPredracunaDto } from "@/api/types";

interface StavkeTableProps {
  predracun: PredracunDto;
  selectedStavkaId: string | null;
  onSelectStavka: (id: string) => void;
  onUpdateKolicina: (stavkaId: string, kolicina: string) => void;
  onRemoveStavka: (stavkaId: string) => void;
  onReorder: (stavke: { id: string; rb: number }[]) => void;
  readOnly?: boolean;
}

export function StavkeTable({
  predracun,
  selectedStavkaId,
  onSelectStavka,
  onUpdateKolicina,
  onRemoveStavka,
  onReorder,
  readOnly,
}: StavkeTableProps) {
  const [lokalneKolicine, setLokalneKolicine] = useState<Record<string, string>>({});
  const [zaBrisanje, setZaBrisanje] = useState<StavkaPredracunaDto | null>(null);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const flatRedoslijed = predracun.stavke;

  function vrijednostZaInput(s: StavkaPredracunaDto) {
    return lokalneKolicine[s.id] ?? s.kolicina;
  }

  function commit(s: StavkaPredracunaDto) {
    const vrijednost = lokalneKolicine[s.id];
    if (vrijednost !== undefined && vrijednost !== "" && vrijednost !== s.kolicina) {
      onUpdateKolicina(s.id, vrijednost);
    }
    setLokalneKolicine((prev) => {
      const next = { ...prev };
      delete next[s.id];
      return next;
    });
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>, s: StavkaPredracunaDto) {
    if (e.key === "Enter" || (e.key === "Tab" && !e.shiftKey)) {
      e.preventDefault();
      commit(s);
      const idx = flatRedoslijed.findIndex((x) => x.id === s.id);
      const sljedeca = flatRedoslijed[idx + 1];
      if (sljedeca) {
        requestAnimationFrame(() => inputRefs.current[sljedeca.id]?.focus());
      } else {
        (e.target as HTMLInputElement).blur();
      }
    } else if (e.key === "Escape") {
      setLokalneKolicine((prev) => {
        const next = { ...prev };
        delete next[s.id];
        return next;
      });
      (e.target as HTMLInputElement).blur();
    }
  }

  function pomjeri(grupaStavke: StavkaPredracunaDto[], s: StavkaPredracunaDto, smjer: -1 | 1) {
    const idx = grupaStavke.findIndex((x) => x.id === s.id);
    const susjed = grupaStavke[idx + smjer];
    if (!susjed) return;
    onReorder([
      { id: s.id, rb: susjed.rb },
      { id: susjed.id, rb: s.rb },
    ]);
  }

  if (predracun.grupe.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-10 text-center text-sm text-muted-foreground">
        Predračun još nema pozicija. Dodajte prvu poziciju iz normativa ili ručno iznad tabele.
      </div>
    );
  }

  return (
    <div className="rounded-lg border bg-card">
      <Table className="min-w-[620px]">
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">Rb</TableHead>
            <TableHead className="w-24">Šifra</TableHead>
            <TableHead>Opis pozicije</TableHead>
            <TableHead className="w-12">JM</TableHead>
            <TableHead className="w-24 text-right">Količina</TableHead>
            <TableHead className="w-24 text-right">Jed. cijena</TableHead>
            <TableHead className="w-24 text-right">Ukupno</TableHead>
            <TableHead className="w-28 text-right">Akcije</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {predracun.grupe.map((grupa) => (
            <Fragment key={grupa.grupaRadova}>
              <TableRow className="bg-muted/60 hover:bg-muted/60">
                <TableCell colSpan={8} className="py-2 font-semibold">
                  {grupa.grupaRadova}
                </TableCell>
              </TableRow>
              {grupa.stavke.map((s) => (
                <TableRow
                  key={s.id}
                  onClick={() => onSelectStavka(s.id)}
                  aria-selected={selectedStavkaId === s.id}
                  className={cn("cursor-pointer", selectedStavkaId === s.id && "bg-accent/60")}
                >
                  <TableCell className="text-muted-foreground">{s.rb}</TableCell>
                  <TableCell className="font-mono text-xs">{s.sifra}</TableCell>
                  <TableCell>
                    {s.opis}
                    {s.rucnaStavka && (
                      <span className="ml-2 rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium uppercase text-secondary-foreground">
                        ručno
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{s.jedinica}</TableCell>
                  <TableCell className="text-right">
                    <label className="sr-only" htmlFor={`kolicina-${s.id}`}>
                      Količina za {s.opis}
                    </label>
                    <input
                      id={`kolicina-${s.id}`}
                      ref={(el) => (inputRefs.current[s.id] = el)}
                      className="celija-input"
                      type="text"
                      inputMode="decimal"
                      disabled={readOnly}
                      value={vrijednostZaInput(s)}
                      onChange={(e) =>
                        setLokalneKolicine((prev) => ({ ...prev, [s.id]: e.target.value }))
                      }
                      onBlur={() => commit(s)}
                      onKeyDown={(e) => handleKeyDown(e, s)}
                    />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatKM(s.jedinicnaCijena)}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{formatKM(s.ukupno)}</TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        disabled={readOnly}
                        aria-label={`Pomjeri poziciju "${s.opis}" gore`}
                        onClick={() => pomjeri(grupa.stavke, s, -1)}
                      >
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        disabled={readOnly}
                        aria-label={`Pomjeri poziciju "${s.opis}" dolje`}
                        onClick={() => pomjeri(grupa.stavke, s, 1)}
                      >
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        disabled={readOnly}
                        aria-label={`Obriši poziciju "${s.opis}"`}
                        onClick={() => setZaBrisanje(s)}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={6} className="text-right text-sm font-medium text-muted-foreground">
                  Međuzbir - {grupa.grupaRadova}
                </TableCell>
                <TableCell className="text-right font-semibold tabular-nums">{formatKM(grupa.meduzbir)}</TableCell>
                <TableCell />
              </TableRow>
            </Fragment>
          ))}
        </TableBody>
      </Table>

      <Dialog open={!!zaBrisanje} onOpenChange={(v) => !v && setZaBrisanje(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Obrisati poziciju?</DialogTitle>
            <DialogDescription>
              {zaBrisanje && (
                <>
                  Pozicija <strong>{zaBrisanje.sifra} - {zaBrisanje.opis}</strong> biće trajno uklonjena iz
                  predračuna. Ova radnja se ne može poništiti.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setZaBrisanje(null)}>
              Odustani
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (zaBrisanje) onRemoveStavka(zaBrisanje.id);
                setZaBrisanje(null);
              }}
            >
              Obriši
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
