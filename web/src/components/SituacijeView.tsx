import { useState } from "react";
import { ArrowLeft, FileText, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { NovaSituacijaDialog } from "@/components/NovaSituacijaDialog";
import { formatDatum, formatKM } from "@/lib/format";
import { api } from "@/api/client";
import { useSituacijeMutations, useSituacijeQuery } from "@/hooks/useSituacije";
import type { PredracunDto, SituacijaDto } from "@/api/types";

// Tab "Situacije": sažetak ugovora (vrijednost, fakturisano, avans, garancija),
// dugme za novu situaciju (samo ako je predračun izdat i nema okončane) i tabela
// svih situacija s iznosima. Brisati se može samo posljednja situacija.

interface SituacijeViewProps {
  predracun: PredracunDto;
  onNazad: () => void;
}

const NAZIV_TIPA: Record<SituacijaDto["tip"], string> = {
  PRIVREMENA: "Privremena",
  OKONCANA: "Okončana",
};

export function SituacijeView({ predracun, onNazad }: SituacijeViewProps) {
  const { data: situacije, isLoading } = useSituacijeQuery(predracun.id);
  const { create, remove } = useSituacijeMutations(predracun.id);
  const [zaBrisanje, setZaBrisanje] = useState<SituacijaDto | null>(null);

  // Izvedene vrijednosti: posljednja situacija (jedina koja se smije brisati),
  // da li već postoji okončana (tad se nove ne mogu praviti) i zbir fakturisanog.
  const zadnja = situacije && situacije.length > 0 ? situacije[situacije.length - 1] : null;
  const imaOkoncanu = situacije?.some((s) => s.tip === "OKONCANA") ?? false;
  const ukupnoFakturisano = (situacije ?? []).reduce((acc, s) => acc + Number(s.ukupnoSaPdv), 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onNazad}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Nazad na predračun
          </Button>
          <h2 className="text-lg font-semibold">Situacije - {predracun.broj}</h2>
        </div>
        {predracun.status === "IZDAT" && !imaOkoncanu && (
          <NovaSituacijaDialog
            predracun={predracun}
            situacije={situacije ?? []}
            onKreiraj={(data) => create.mutate(data)}
            ucitavanje={create.isPending}
          />
        )}
      </div>

      {predracun.status !== "IZDAT" && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Situacije se mogu kreirati tek nakon što izdate predračun - vratite se na tab
          "Predračun" i izdajte ga.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 rounded-lg border bg-card p-5 sm:grid-cols-4">
        <div>
          <div className="text-xs text-muted-foreground">Vrijednost ugovora (sa PDV-om)</div>
          <div className="text-lg font-semibold tabular-nums">{formatKM(predracun.totals.ukupnoSaPdv)}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Ukupno fakturisano do sada</div>
          <div className="text-lg font-semibold tabular-nums">{formatKM(ukupnoFakturisano)}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Avans</div>
          <div className="text-lg font-semibold">
            {predracun.avansProcenat ? `${predracun.avansProcenat}%` : "—"}
          </div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Garancija</div>
          <div className="text-lg font-semibold">
            {predracun.garancijaProcenat ? `${predracun.garancijaProcenat}%` : "—"}
          </div>
        </div>
      </div>

      {isLoading && (
        <div className="space-y-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      )}

      {!isLoading && situacije?.length === 0 && (
        <div className="rounded-lg border bg-card p-10 text-center text-sm text-muted-foreground">
          Još nema situacija za ovaj predračun. Kreirajte prvu privremenu situaciju iznad.
        </div>
      )}

      {!isLoading && situacije && situacije.length > 0 && (
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Broj</TableHead>
                <TableHead>Tip</TableHead>
                <TableHead>Datum</TableHead>
                <TableHead className="text-right">Ukupno ovaj put</TableHead>
                <TableHead className="text-right">Odbijen avans</TableHead>
                <TableHead className="text-right">Zadržana garancija</TableHead>
                <TableHead className="text-right">Za isplatu</TableHead>
                <TableHead className="text-right">Akcije</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {situacije.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">#{s.broj}</TableCell>
                  <TableCell>
                    <span
                      className={
                        s.tip === "OKONCANA"
                          ? "inline-flex items-center rounded-md bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800"
                          : "inline-flex items-center rounded-md bg-secondary px-2 py-0.5 text-xs font-semibold text-secondary-foreground"
                      }
                    >
                      {NAZIV_TIPA[s.tip]}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDatum(s.datum)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatKM(s.ukupnoSaPdv)}</TableCell>
                  <TableCell className="text-right tabular-nums text-amber-700">
                    {Number(s.avansOdbijenOvajPut) > 0 ? `-${formatKM(s.avansOdbijenOvajPut)}` : "—"}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-amber-700">
                    {Number(s.garancijaZadrzanaOvajPut) > 0 ? `-${formatKM(s.garancijaZadrzanaOvajPut)}` : "—"}
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{formatKM(s.zaIsplatu)}</TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-0.5">
                      <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Izvoz PDF za situaciju ${s.broj}`} asChild>
                        <a href={api.exportSituacijaPdfUrl(s.id)} target="_blank" rel="noopener noreferrer">
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </Button>
                      {zadnja?.id === s.id && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          aria-label={`Obriši situaciju ${s.broj}`}
                          onClick={() => setZaBrisanje(s)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={!!zaBrisanje} onOpenChange={(v) => !v && setZaBrisanje(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Obrisati situaciju?</DialogTitle>
            <DialogDescription>
              {zaBrisanje && (
                <>
                  Situacija <strong>br. {zaBrisanje.broj}</strong> biće trajno obrisana. Ova radnja se ne
                  može poništiti.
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
                if (zaBrisanje) remove.mutate(zaBrisanje.id);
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
