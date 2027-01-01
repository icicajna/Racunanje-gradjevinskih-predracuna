import { useEffect, useRef, useState } from "react";
import { Loader2, CheckCircle2, Info, Lock, Unlock, Receipt } from "lucide-react";
import type { UseMutationResult } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { PredracunDto } from "@/api/types";
import { datumZaInput } from "@/lib/format";

// Zaglavlje predračuna: naziv objekta, investitor, datum, koeficijent i (za
// firmine) avans/garancija, plus dugmad izdaj/vrati-u-izradu. Polja se čuvaju
// AUTOMATSKI dok korisnik kuca (debounce), bez dugmeta "Sačuvaj".

// Skup polja zaglavlja koja se mogu poslati na izmjenu (sva su opciona -
// šalje se samo ono što se promijenilo).
type HeaderPatch = Partial<{
  nazivObjekta: string;
  investitor: string;
  investitorAdresa: string;
  investitorId: string;
  datum: string;
  koeficijent: string;
  avansProcenat: string;
  garancijaProcenat: string;
}>;

interface PredracunHeaderProps {
  predracun: PredracunDto;
  updateHeader: UseMutationResult<PredracunDto, unknown, HeaderPatch>;
  izdaj?: UseMutationResult<PredracunDto, unknown, void>;
  vratiUIzradu?: UseMutationResult<PredracunDto, unknown, void>;
  onOtvoriSituacije?: () => void;
  /** Javni predračun (bez prijave) - nema status/situacije/izdavanje/avans/garanciju. */
  javni?: boolean;
}

export function PredracunHeader({
  predracun,
  updateHeader,
  izdaj,
  vratiUIzradu,
  onOtvoriSituacije,
  javni = false,
}: PredracunHeaderProps) {
  // Izdat = zaključan (sva polja onemogućena). Javni predračuni nemaju taj status.
  const izdat = !javni && predracun.status === "IZDAT";
  // Lokalne kopije polja (da unos bude trenutan), uz indikator "saving" i
  // reference na debounce tajmer i "čekaonicu" izmjena.
  const [naziv, setNaziv] = useState(predracun.nazivObjekta);
  const [investitor, setInvestitor] = useState(predracun.investitor);
  const [investitorAdresa, setInvestitorAdresa] = useState(predracun.investitorAdresa ?? "");
  const [investitorId, setInvestitorId] = useState(predracun.investitorId ?? "");
  const [datum, setDatum] = useState(datumZaInput(predracun.datum));
  const [koeficijent, setKoeficijent] = useState(predracun.koeficijent);
  const [avansProcenat, setAvansProcenat] = useState(predracun.avansProcenat ?? "");
  const [garancijaProcenat, setGarancijaProcenat] = useState(predracun.garancijaProcenat ?? "");
  const [saving, setSaving] = useState(false);
  const [potvrdaOtvorena, setPotvrdaOtvorena] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const cekaUpis = useRef<HeaderPatch>({});

  // Kad se otvori DRUGI predračun (promijeni se id), napuni polja njegovim podacima.
  useEffect(() => {
    setNaziv(predracun.nazivObjekta);
    setInvestitor(predracun.investitor);
    setInvestitorAdresa(predracun.investitorAdresa ?? "");
    setInvestitorId(predracun.investitorId ?? "");
    setDatum(datumZaInput(predracun.datum));
    setKoeficijent(predracun.koeficijent);
    setAvansProcenat(predracun.avansProcenat ?? "");
    setGarancijaProcenat(predracun.garancijaProcenat ?? "");
  }, [predracun.id]);

  // Automatsko čuvanje s odgodom (debounce 600ms): spoji izmjenu s eventualnim
  // ranije zakazanim izmjenama i tek nakon pauze u kucanju pošalji sve odjednom.
  function scheduleSave(patch: HeaderPatch) {
    // Spoji sa već zakazanim izmjenama (ne zamijeni) - inače brza izmjena dva
    // polja unutar debounce prozora briše prethodno polje iz zahtjeva.
    cekaUpis.current = { ...cekaUpis.current, ...patch };
    setSaving(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const zaSlanje = cekaUpis.current;
      cekaUpis.current = {};
      updateHeader.mutate(zaSlanje, { onSettled: () => setSaving(false) });
    }, 600);
  }

  return (
    <TooltipProvider delayDuration={200}>
    <section className="rounded-lg border bg-card p-4" aria-label="Zaglavlje predračuna">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="rounded-md bg-primary/10 px-2.5 py-1 text-sm font-semibold text-primary">
            {predracun.broj}
          </span>
          {izdat ? (
            <span className="flex items-center gap-1 rounded-md bg-blue-100 px-2.5 py-1 text-sm font-semibold text-blue-800">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Izdato
            </span>
          ) : (
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground" aria-live="polite">
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Čuva se…
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-green-600" aria-hidden="true" />
                  Sačuvano
                </>
              )}
            </div>
          )}
        </div>

        {!javni && (
          <div className="flex items-center gap-2">
            {izdat && onOtvoriSituacije && (
              <Button variant="outline" size="sm" onClick={onOtvoriSituacije}>
                <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                Situacije
              </Button>
            )}
            {izdat ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => vratiUIzradu?.mutate()}
                disabled={vratiUIzradu?.isPending}
              >
                <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                Vrati u izradu
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setPotvrdaOtvorena(true)}>
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Izdaj predračun
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1">
          <Label htmlFor="nazivObjekta">Naziv objekta</Label>
          <Input
            id="nazivObjekta"
            value={naziv}
            disabled={izdat}
            onChange={(e) => {
              setNaziv(e.target.value);
              scheduleSave({ nazivObjekta: e.target.value });
            }}
            placeholder="Npr. Stambeni objekat - Faza I"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="investitor">Investitor</Label>
          <Input
            id="investitor"
            value={investitor}
            disabled={izdat}
            onChange={(e) => {
              setInvestitor(e.target.value);
              scheduleSave({ investitor: e.target.value });
            }}
            placeholder="Naziv investitora"
          />
        </div>
        {!javni && (
          <>
            <div className="space-y-1">
              <Label htmlFor="investitorAdresa">Adresa investitora</Label>
              <Input
                id="investitorAdresa"
                value={investitorAdresa}
                disabled={izdat}
                onChange={(e) => {
                  setInvestitorAdresa(e.target.value);
                  scheduleSave({ investitorAdresa: e.target.value });
                }}
                placeholder="Ulica i grad (za račun)"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="investitorId">ID broj investitora</Label>
              <Input
                id="investitorId"
                value={investitorId}
                disabled={izdat}
                onChange={(e) => {
                  setInvestitorId(e.target.value);
                  scheduleSave({ investitorId: e.target.value });
                }}
                placeholder="ID/MB kupca (za račun)"
              />
            </div>
          </>
        )}
        <div className="space-y-1">
          <Label htmlFor="datum">Datum</Label>
          <Input
            id="datum"
            type="date"
            value={datum}
            disabled={izdat}
            onChange={(e) => {
              setDatum(e.target.value);
              scheduleSave({ datum: e.target.value });
            }}
          />
        </div>
        <div className="space-y-1">
          {/* inline-flex drži Info ikonicu u ravni s tekstom labele (inače "bježi" gore). */}
          <Label htmlFor="koeficijent" className="inline-flex items-center gap-1">
            Koeficijent režije i dobiti
            <Tooltip>
              <TooltipTrigger asChild>
                <span
                  role="button"
                  tabIndex={0}
                  aria-label="Objašnjenje koeficijenta"
                  className="rounded text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Info className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </TooltipTrigger>
              <TooltipContent className="max-w-[220px]">
                Primjenjuje se na nove pozicije iz normativa (npr. 1,075).
              </TooltipContent>
            </Tooltip>
          </Label>
          <Input
            id="koeficijent"
            type="number"
            step="0.001"
            min="0"
            value={koeficijent}
            disabled={izdat}
            onChange={(e) => {
              setKoeficijent(e.target.value);
              if (e.target.value) scheduleSave({ koeficijent: e.target.value });
            }}
          />
        </div>
        {!javni && (
          <>
            <div className="space-y-1">
              <Label htmlFor="avansProcenat">Avans %</Label>
              <Input
                id="avansProcenat"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={avansProcenat}
                disabled={izdat}
                placeholder="npr. 30"
                onChange={(e) => {
                  setAvansProcenat(e.target.value);
                  if (e.target.value) scheduleSave({ avansProcenat: e.target.value });
                }}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="garancijaProcenat">Garancija %</Label>
              <Input
                id="garancijaProcenat"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={garancijaProcenat}
                disabled={izdat}
                placeholder="npr. 5"
                onChange={(e) => {
                  setGarancijaProcenat(e.target.value);
                  if (e.target.value) scheduleSave({ garancijaProcenat: e.target.value });
                }}
              />
              <p className="text-xs text-muted-foreground">Uslovi za situacije - podesiti prije izdavanja.</p>
            </div>
          </>
        )}
      </div>

      {!javni && (
      <Dialog open={potvrdaOtvorena} onOpenChange={setPotvrdaOtvorena}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Izdati predračun?</DialogTitle>
            <DialogDescription>
              Predračun <strong>{predracun.broj}</strong> će biti zaključan za sve izmjene (zaglavlje,
              stavke, cijene) i izuzet iz budućih ažuriranja cijena resursa - kao predat klijentu dokument.
              Kasnije ga možete vratiti u izradu ako zatreba revizija.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPotvrdaOtvorena(false)}>
              Odustani
            </Button>
            <Button
              onClick={() => {
                izdaj?.mutate();
                setPotvrdaOtvorena(false);
              }}
            >
              Izdaj predračun
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      )}
    </section>
    </TooltipProvider>
  );
}
