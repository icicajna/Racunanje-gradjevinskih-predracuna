import { useState } from "react";
import { PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

// Dijalog za dodavanje "ručne" stavke - pozicije koje nema u šifarniku. Korisnik
// sam unese opis, grupu, jedinicu, količinu i cijenu. onDodaj prosljeđuje te
// podatke (App ih pošalje backendu).

interface RucnaStavkaDialogProps {
  onDodaj: (data: { opis: string; jedinica: string; grupaRadova: string; kolicina: string; jedinicnaCijena: string }) => void;
  ucitavanje?: boolean;
  readOnly?: boolean; // izdat predračun - dugme onemogućeno
}

const PRAZNA_FORMA = { opis: "", jedinica: "", grupaRadova: "", kolicina: "1", jedinicnaCijena: "" };

export function RucnaStavkaDialog({ onDodaj, ucitavanje, readOnly }: RucnaStavkaDialogProps) {
  const [open, setOpen] = useState(false); // je li dijalog otvoren
  const [forma, setForma] = useState(PRAZNA_FORMA); // vrijednosti polja

  // Slanje: proslijedi podatke, isprazni formu i zatvori dijalog.
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onDodaj(forma);
    setForma(PRAZNA_FORMA);
    setOpen(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) setForma(PRAZNA_FORMA);
      }}
    >
      <Button variant="outline" disabled={ucitavanje || readOnly} onClick={() => setOpen(true)}>
        <PenLine className="h-4 w-4" aria-hidden="true" />
        Ručna stavka
      </Button>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Nova ručna stavka</DialogTitle>
            <DialogDescription>
              Dodajte poziciju koja nije u bazi normativa - unesite cijenu direktno.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="col-span-2 space-y-1.5">
              <Label htmlFor="rs-opis">Opis pozicije</Label>
              <Input
                id="rs-opis"
                required
                value={forma.opis}
                onChange={(e) => setForma((f) => ({ ...f, opis: e.target.value }))}
                placeholder="Npr. Dovoz i odvoz mehanizacije"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rs-grupa">Grupa radova</Label>
              <Input
                id="rs-grupa"
                required
                value={forma.grupaRadova}
                onChange={(e) => setForma((f) => ({ ...f, grupaRadova: e.target.value }))}
                placeholder="Npr. Ostalo"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rs-jm">Jedinica mjere</Label>
              <Input
                id="rs-jm"
                required
                value={forma.jedinica}
                onChange={(e) => setForma((f) => ({ ...f, jedinica: e.target.value }))}
                placeholder="Npr. kom, m2, h"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rs-kolicina">Količina</Label>
              <Input
                id="rs-kolicina"
                required
                type="number"
                step="0.001"
                min="0"
                value={forma.kolicina}
                onChange={(e) => setForma((f) => ({ ...f, kolicina: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rs-cijena">Jedinična cijena (KM)</Label>
              <Input
                id="rs-cijena"
                required
                type="number"
                step="0.01"
                min="0"
                value={forma.jedinicnaCijena}
                onChange={(e) => setForma((f) => ({ ...f, jedinicnaCijena: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit">Dodaj stavku</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
