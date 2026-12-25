import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatKM } from "@/lib/format";
import type { CreateSituacijaInput, PredracunDto, SituacijaDto, TipSituacije } from "@/api/types";

interface NovaSituacijaDialogProps {
  predracun: PredracunDto;
  situacije: SituacijaDto[];
  onKreiraj: (data: CreateSituacijaInput) => void;
  ucitavanje?: boolean;
}

// Dijalog za kreiranje nove situacije: za svaku stavku predračuna korisnik unese
// koliko je izvedeno OVAJ put. Prikazuje ugovoreno i izvedeno do sada radi
// orijentacije; prazni unosi se preskaču. Kod okončane nudi "popuni preostalo".
export function NovaSituacijaDialog({ predracun, situacije, onKreiraj, ucitavanje }: NovaSituacijaDialogProps) {
  const [open, setOpen] = useState(false);
  const [tip, setTip] = useState<TipSituacije>("PRIVREMENA");
  const [periodOd, setPeriodOd] = useState("");
  const [periodDo, setPeriodDo] = useState("");
  const [napomena, setNapomena] = useState("");
  // Unos izvedenih količina ovaj put: ključ = id stavke, vrijednost = uneseni tekst.
  const [izvedeno, setIzvedeno] = useState<Record<string, string>>({});

  // Mapa "koliko je svake stavke izvedeno DO SADA" (iz svih ranijih situacija),
  // da je prikažemo uz svaku stavku. useMemo = računa se samo kad se situacije promijene.
  const kumulativnoDoSadaMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const sit of situacije) {
      for (const st of sit.stavke) {
        map.set(st.stavkaPredracunaId, st.kumulativnoIzvedeno);
      }
    }
    return map;
  }, [situacije]);

  function resetuj() {
    setTip("PRIVREMENA");
    setPeriodOd("");
    setPeriodDo("");
    setNapomena("");
    setIzvedeno({});
  }

  // Za okončanu situaciju: automatski popuni sve preostale količine
  // (ugovoreno − izvedeno do sada) da se projekat "zatvori" do kraja.
  function popuniPreostalo() {
    const next: Record<string, string> = {};
    for (const s of predracun.stavke) {
      const doSada = Number(kumulativnoDoSadaMap.get(s.id) ?? "0");
      const preostalo = Number(s.kolicina) - doSada;
      if (preostalo > 0) next[s.id] = preostalo.toString();
    }
    setIzvedeno(next);
  }

  // Slanje: uzmi samo stavke s pozitivnim unosom; ako nema nijedne, javi grešku.
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const stavke = predracun.stavke
      .map((s) => ({ stavkaPredracunaId: s.id, izvedenoOvajPut: izvedeno[s.id] }))
      .filter((s) => s.izvedenoOvajPut && Number(s.izvedenoOvajPut) > 0);

    if (stavke.length === 0) {
      toast.error("Unesite izvedenu količinu za barem jednu poziciju.");
      return;
    }

    onKreiraj({
      tip,
      periodOd: periodOd || undefined,
      periodDo: periodDo || undefined,
      napomena: napomena || undefined,
      stavke,
    });
    resetuj();
    setOpen(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) resetuj();
      }}
    >
      <Button onClick={() => setOpen(true)} disabled={ucitavanje}>
        Nova situacija
      </Button>
      <DialogContent className="max-w-4xl">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Nova situacija - {predracun.broj}</DialogTitle>
            <DialogDescription>
              Unesite izvedenu količinu ovaj put za pozicije koje su rađene u ovom periodu. Pozicije bez
              unosa se preskaču.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="sit-tip">Tip</Label>
              <select
                id="sit-tip"
                value={tip}
                onChange={(e) => setTip(e.target.value as TipSituacije)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="PRIVREMENA">Privremena</option>
                <option value="OKONCANA">Okončana</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sit-od">Period od</Label>
              <Input id="sit-od" type="date" value={periodOd} onChange={(e) => setPeriodOd(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sit-do">Period do</Label>
              <Input id="sit-do" type="date" value={periodDo} onChange={(e) => setPeriodDo(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sit-napomena">Napomena</Label>
              <Input id="sit-napomena" value={napomena} onChange={(e) => setNapomena(e.target.value)} />
            </div>
          </div>

          {tip === "OKONCANA" && (
            <Button type="button" variant="outline" size="sm" className="mt-3" onClick={popuniPreostalo}>
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
              Popuni preostale količine
            </Button>
          )}

          <div className="mt-3 max-h-[45vh] overflow-y-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Šifra</TableHead>
                  <TableHead>Opis</TableHead>
                  <TableHead className="text-right">Ugovoreno</TableHead>
                  <TableHead className="text-right">Izvedeno do sada</TableHead>
                  <TableHead className="w-32 text-right">Izvedeno ovaj put</TableHead>
                  <TableHead className="text-right">Iznos ovaj put</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {predracun.stavke.map((s) => {
                  const doSada = kumulativnoDoSadaMap.get(s.id) ?? "0";
                  const unos = izvedeno[s.id] ?? "";
                  const iznos = unos ? Number(unos) * Number(s.jedinicnaCijena) : 0;
                  return (
                    <TableRow key={s.id}>
                      <TableCell className="font-mono text-xs">{s.sifra}</TableCell>
                      <TableCell className="max-w-xs truncate">{s.opis}</TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {s.kolicina} {s.jedinica}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {doSada} {s.jedinica}
                      </TableCell>
                      <TableCell className="text-right">
                        <label className="sr-only" htmlFor={`izv-${s.id}`}>
                          Izvedeno ovaj put za {s.opis}
                        </label>
                        <input
                          id={`izv-${s.id}`}
                          className="celija-input"
                          type="text"
                          inputMode="decimal"
                          value={unos}
                          onChange={(e) => setIzvedeno((prev) => ({ ...prev, [s.id]: e.target.value }))}
                        />
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {unos ? formatKM(iznos) : "—"}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <DialogFooter>
            <Button type="submit">Sačuvaj situaciju</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
