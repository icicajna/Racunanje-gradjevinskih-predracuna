import { Fragment, useRef, useState } from "react";
import { Calculator, ChevronDown, ChevronUp, Trash2 } from "lucide-react";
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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AnalizaCijeneSadrzaj } from "@/components/AnalizaCijeneSadrzaj";
import { formatKM, sentenceCase } from "@/lib/format";
import type { PredracunDto, StavkaPredracunaDto } from "@/api/types";

// Glavna tabela stavki predračuna: prikaz po grupama, uređivanje količine,
// pomjeranje redoslijeda (strelice), brisanje (uz potvrdu). Klik na jediničnu
// cijenu otvara popover s raščlanom (analizom) cijene te pozicije.

// Očisti fragment teksta: ukloni vodeću crticu/tačku i višak razmaka/zareza.
function ocisti(s: string | null): string {
  return (s ?? "")
    .trim()
    .replace(/^[-–•\s]+/, "")
    .replace(/[\s,;]+$/, "")
    .trim();
}

/** Glavni tekst u tabeli: poglavlje (viši nivo). Fallback na opis za ručne/stare stavke. */
function glavniNivo(s: StavkaPredracunaDto): string {
  const p = sentenceCase(ocisti(s.poglavlje));
  return p || s.opis;
}

/** Konkretna pozicija unutar poglavlja: grupa › operacija. Prikazuje se kao
 *  manji drugi red da bi se stavke istog poglavlja razlikovale bez klika. */
function detaljPozicije(s: StavkaPredracunaDto): string {
  return [s.grupe, s.operacija].map((x) => sentenceCase(ocisti(x))).filter(Boolean).join(" › ");
}

interface StavkeTableProps {
  predracun: PredracunDto;
  onUpdateKolicina: (stavkaId: string, kolicina: string) => void;
  onRemoveStavka: (stavkaId: string) => void;
  onReorder: (stavke: { id: string; rb: number }[]) => void;
  readOnly?: boolean;
}

export function StavkeTable({
  predracun,
  onUpdateKolicina,
  onRemoveStavka,
  onReorder,
  readOnly,
}: StavkeTableProps) {
  // Lokalno stanje: vrijednosti polja količine dok korisnik kuca (prije slanja),
  // koja je stavka u dijalogu za brisanje, i reference na input polja (za fokus).
  const [lokalneKolicine, setLokalneKolicine] = useState<Record<string, string>>({});
  const [zaBrisanje, setZaBrisanje] = useState<StavkaPredracunaDto | null>(null);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const flatRedoslijed = predracun.stavke;

  // Šta prikazati u polju: ono što korisnik upravo kuca (ako postoji) ili vrijednost iz baze.
  function vrijednostZaInput(s: StavkaPredracunaDto) {
    return lokalneKolicine[s.id] ?? s.kolicina;
  }

  // "Potvrdi" izmjenu količine: pošalji na server samo ako se stvarno promijenila,
  // pa obriši lokalnu privremenu vrijednost (dalje se prikazuje ona iz baze).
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

  // Tastatura u polju količine: Enter/Tab potvrde i skoče na sljedeće polje
  // (brz unos niz tabelu), a Escape poništi izmjenu i izađe iz polja.
  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>, s: StavkaPredracunaDto) {
    if (e.key === "Enter" || (e.key === "Tab" && !e.shiftKey)) {
      e.preventDefault();
      commit(s);
      const idx = flatRedoslijed.findIndex((x) => x.id === s.id);
      const sljedeca = flatRedoslijed[idx + 1];
      if (sljedeca) {
        // requestAnimationFrame: sačekaj da se DOM osvježi pa fokusiraj sljedeći input.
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

  // Pomjeranje stavke gore/dolje unutar njene grupe: zamijeni redne brojeve (rb)
  // sa susjednom stavkom u datom smjeru (-1 gore, +1 dolje) i pošalji na server.
  function pomjeri(grupaStavke: StavkaPredracunaDto[], s: StavkaPredracunaDto, smjer: -1 | 1) {
    const idx = grupaStavke.findIndex((x) => x.id === s.id);
    const susjed = grupaStavke[idx + smjer];
    if (!susjed) return; // nema susjeda (vrh/dno) - ništa
    onReorder([
      { id: s.id, rb: susjed.rb },
      { id: susjed.id, rb: s.rb },
    ]);
  }

  // Prazan predračun: umjesto prazne tabele prikaži uputu šta dalje.
  if (predracun.grupe.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-10 text-center text-sm text-muted-foreground">
        Predračun još nema pozicija. Dodajte prvu poziciju iz normativa ili ručno iznad tabele.
      </div>
    );
  }

  // TooltipProvider omogućava "hover" objašnjenja na dugmićima (strelice, kanta).
  // delayDuration=200 -> tooltip se pojavi nakon 200ms zadržavanja mišem.
  return (
    <TooltipProvider delayDuration={200}>
    <div className="rounded-lg border bg-card">
      <Table className="min-w-[680px]">
        <TableHeader>
          <TableRow>
            <TableHead className="w-9">Rb</TableHead>
            <TableHead className="w-20">Šifra</TableHead>
            <TableHead className="min-w-[200px]">Opis pozicije</TableHead>
            <TableHead className="w-10 text-center">JM</TableHead>
            <TableHead className="w-24 text-right">Količina</TableHead>
            <TableHead className="w-32 whitespace-nowrap text-right">Jed. cijena</TableHead>
            <TableHead className="w-32 whitespace-nowrap text-right">Ukupno</TableHead>
            <TableHead className="w-24 text-right">Akcije</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {/* Za svaku grupu radova: naslovni red grupe, pa njene stavke, pa red međuzbira. */}
          {predracun.grupe.map((grupa) => (
            <Fragment key={grupa.grupaRadova}>
              <TableRow className="bg-muted/60 hover:bg-muted/60">
                <TableCell colSpan={8} className="py-2 font-semibold">
                  {sentenceCase(grupa.grupaRadova)}
                </TableCell>
              </TableRow>
              {/* Red stavke: dva reda teksta u opisu (poglavlje + grupa›operacija), */}
              {/* polje količine, cijene, i dugmad za akcije. Klik na red bira stavku. */}
              {grupa.stavke.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="align-top text-muted-foreground">{s.rb}</TableCell>
                  <TableCell className="align-top font-mono text-xs">{s.sifra}</TableCell>
                  <TableCell>
                    <div className="min-w-0">
                      <div className="break-words font-medium leading-snug">
                        {glavniNivo(s)}
                        {s.rucnaStavka && (
                          <span className="ml-2 rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium uppercase text-secondary-foreground">
                            ručno
                          </span>
                        )}
                      </div>
                      {detaljPozicije(s) && (
                        <div className="mt-0.5 break-words text-xs leading-snug text-muted-foreground">
                          {detaljPozicije(s)}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-center text-muted-foreground">{s.jedinica}</TableCell>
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
                  <TableCell className="whitespace-nowrap text-right tabular-nums">
                    {/* Klik na cijenu otvara raščlanu (analizu) u popoveru.
                        Isprekidana linija + ikonica kalkulatora signaliziraju da je klikabilno. */}
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 rounded-sm underline decoration-dotted decoration-muted-foreground/60 underline-offset-4 transition-colors hover:text-primary hover:decoration-primary focus-visible:text-primary focus-visible:decoration-primary"
                          aria-label={`Analiza cijene za poziciju ${s.sifra || s.opis}`}
                        >
                          {formatKM(s.jedinicnaCijena)}
                          <Calculator className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent align="end" className="w-64">
                        <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
                          <Calculator className="h-4 w-4 text-primary" aria-hidden="true" />
                          Analiza cijene
                        </div>
                        <AnalizaCijeneSadrzaj stavka={s} />
                      </PopoverContent>
                    </Popover>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right font-medium tabular-nums">
                    {formatKM(s.ukupno)}
                  </TableCell>
                  {/* stopPropagation: klik na dugmad NE smije i da označi red (stavku). */}
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-0.5">
                      <Tooltip>
                        <TooltipTrigger asChild>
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
                        </TooltipTrigger>
                        <TooltipContent>Pomjeri poziciju gore</TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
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
                        </TooltipTrigger>
                        <TooltipContent>Pomjeri poziciju dolje</TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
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
                        </TooltipTrigger>
                        <TooltipContent>Obriši poziciju iz predračuna</TooltipContent>
                      </Tooltip>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={6} className="text-right text-sm font-medium text-muted-foreground">
                  Međuzbir - {sentenceCase(grupa.grupaRadova)}
                </TableCell>
                <TableCell className="whitespace-nowrap text-right font-semibold tabular-nums">
                  {formatKM(grupa.meduzbir)}
                </TableCell>
                <TableCell />
              </TableRow>
            </Fragment>
          ))}
        </TableBody>
      </Table>

      {/* Dijalog potvrde brisanja - otvoren je dok "zaBrisanje" nije null. */}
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
    </TooltipProvider>
  );
}
