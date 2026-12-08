import { useState } from "react";
import { ArrowLeft, BookText, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDatum, datumZaInput } from "@/lib/format";
import { useDnevnikMutations, useDnevnikQuery } from "@/hooks/useDnevnik";
import type { PredracunDto } from "@/api/types";

interface DnevnikViewProps {
  predracun: PredracunDto;
  onNazad: () => void;
}

const PRAZNA_FORMA = {
  datum: datumZaInput(new Date()),
  vremenskiUslovi: "",
  brojRadnika: "",
  mehanizacija: "",
  opisRadova: "",
  materijalIsporucen: "",
  napomena: "",
};

export function DnevnikView({ predracun, onNazad }: DnevnikViewProps) {
  const { data: unosi, isLoading } = useDnevnikQuery(predracun.id);
  const { create, remove } = useDnevnikMutations(predracun.id);
  const [open, setOpen] = useState(false);
  const [forma, setForma] = useState(PRAZNA_FORMA);

  const najnoviji = unosi && unosi.length > 0 ? unosi[0] : null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    create.mutate({
      datum: forma.datum,
      vremenskiUslovi: forma.vremenskiUslovi || undefined,
      brojRadnika: forma.brojRadnika ? Number(forma.brojRadnika) : undefined,
      mehanizacija: forma.mehanizacija || undefined,
      opisRadova: forma.opisRadova,
      materijalIsporucen: forma.materijalIsporucen || undefined,
      napomena: forma.napomena || undefined,
    });
    setForma(PRAZNA_FORMA);
    setOpen(false);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onNazad}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Nazad na predračun
          </Button>
          <h2 className="text-lg font-semibold">Dnevnik radova - {predracun.broj}</h2>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setForma(PRAZNA_FORMA); }}>
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Novi unos
          </Button>
          <DialogContent>
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>Novi unos u dnevnik</DialogTitle>
                <DialogDescription>
                  Praktična evidencija radova na gradilištu - nije pravna zamjena za propisani
                  građevinski dnevnik.
                </DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="dn-datum">Datum</Label>
                  <Input
                    id="dn-datum"
                    type="date"
                    required
                    value={forma.datum}
                    onChange={(e) => setForma((f) => ({ ...f, datum: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dn-vrijeme">Vremenski uslovi</Label>
                  <Input
                    id="dn-vrijeme"
                    value={forma.vremenskiUslovi}
                    onChange={(e) => setForma((f) => ({ ...f, vremenskiUslovi: e.target.value }))}
                    placeholder="Npr. Sunčano, +18°C"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dn-radnici">Broj radnika</Label>
                  <Input
                    id="dn-radnici"
                    type="number"
                    min="0"
                    value={forma.brojRadnika}
                    onChange={(e) => setForma((f) => ({ ...f, brojRadnika: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dn-mehanizacija">Mehanizacija</Label>
                  <Input
                    id="dn-mehanizacija"
                    value={forma.mehanizacija}
                    onChange={(e) => setForma((f) => ({ ...f, mehanizacija: e.target.value }))}
                    placeholder="Npr. bager, kran"
                  />
                </div>
                <div className="col-span-2 space-y-1.5">
                  <Label htmlFor="dn-opis">Opis izvedenih radova</Label>
                  <Input
                    id="dn-opis"
                    required
                    value={forma.opisRadova}
                    onChange={(e) => setForma((f) => ({ ...f, opisRadova: e.target.value }))}
                    placeholder="Šta je rađeno danas"
                  />
                </div>
                <div className="col-span-2 space-y-1.5">
                  <Label htmlFor="dn-materijal">Isporučen materijal</Label>
                  <Input
                    id="dn-materijal"
                    value={forma.materijalIsporucen}
                    onChange={(e) => setForma((f) => ({ ...f, materijalIsporucen: e.target.value }))}
                  />
                </div>
                <div className="col-span-2 space-y-1.5">
                  <Label htmlFor="dn-napomena">Napomena</Label>
                  <Input
                    id="dn-napomena"
                    value={forma.napomena}
                    onChange={(e) => setForma((f) => ({ ...f, napomena: e.target.value }))}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={create.isPending}>Dodaj unos</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading && (
        <div className="space-y-2">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      )}

      {!isLoading && unosi?.length === 0 && (
        <div className="rounded-lg border bg-card p-10 text-center text-sm text-muted-foreground">
          <BookText className="mx-auto mb-2 h-6 w-6 text-muted-foreground" aria-hidden="true" />
          Još nema unosa u dnevniku. Dodajte prvi iznad.
        </div>
      )}

      <div className="space-y-3">
        {unosi?.map((u) => (
          <div key={u.id} className="rounded-lg border bg-card p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-semibold">{formatDatum(u.datum)}</span>
                <span className="text-muted-foreground">- {u.autor}</span>
              </div>
              {najnoviji?.id === u.id && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-destructive hover:text-destructive"
                  aria-label="Obriši unos"
                  onClick={() => remove.mutate(u.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              )}
            </div>
            <p className="text-sm">{u.opisRadova}</p>
            <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground sm:grid-cols-4">
              {u.vremenskiUslovi && (
                <div><dt className="inline font-medium">Vrijeme: </dt><dd className="inline">{u.vremenskiUslovi}</dd></div>
              )}
              {u.brojRadnika != null && (
                <div><dt className="inline font-medium">Radnika: </dt><dd className="inline">{u.brojRadnika}</dd></div>
              )}
              {u.mehanizacija && (
                <div><dt className="inline font-medium">Mehanizacija: </dt><dd className="inline">{u.mehanizacija}</dd></div>
              )}
              {u.materijalIsporucen && (
                <div><dt className="inline font-medium">Materijal: </dt><dd className="inline">{u.materijalIsporucen}</dd></div>
              )}
            </dl>
            {u.napomena && <p className="mt-2 text-xs italic text-muted-foreground">{u.napomena}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
