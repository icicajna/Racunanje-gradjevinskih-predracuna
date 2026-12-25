import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { HardHat, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PredracunHeader } from "@/components/PredracunHeader";
import { NormativiSidebar } from "@/components/NormativiSidebar";
import { RucnaStavkaDialog } from "@/components/RucnaStavkaDialog";
import { StavkeTable } from "@/components/StavkeTable";
import { AnalizaCijenePanel } from "@/components/AnalizaCijenePanel";
import { PretplataDialog } from "@/components/PretplataDialog";
import { TotalsFooter } from "@/components/TotalsFooter";
import { api, ApiError } from "@/api/client";
import { useJavniPredracunMutations, useJavniPredracunQuery } from "@/hooks/useJavniPredracun";

// Ključ pod kojim u sessionStorage pamtimo id tekućeg javnog predračuna,
// da isti predračun preživi slučajno osvježavanje stranice u istoj kartici.
const SESSION_KLJUC = "javniPredracunId";

/**
 * Besplatna (javna) verzija dozvoljava najviše ovoliko pozicija po predračunu.
 * Mora odgovarati JAVNI_MAX_STAVKI na serveru (api/.../predracuni.service.ts),
 * koji je konačna provjera - ovdje je samo da se paywall pokaže odmah, bez
 * nepotrebnog poziva serveru.
 */
const JAVNI_MAX_STAVKI = 20;

// Pretvara bilo kakvu grešku u čitljivu poruku: poznatu API grešku prikažemo
// doslovno, a sve ostalo generičkom porukom (ne otkrivamo interne detalje).
function porukaGreske(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  return "Došlo je do neočekivane greške. Pokušajte ponovo.";
}

/**
 * Javni alat (bez prijave) - samostalna izrada predračuna radi poređenja cijena.
 * Predračun se ne čuva trajno niti dijeli linkom - samo izvoz PDF/Excel na kraju
 * (sessionStorage čuva id da preživi slučajan refresh u istoj kartici).
 */
export function JavniAlat() {
  const qc = useQueryClient();
  const [predracunId, setPredracunId] = useState<string | null>(null); // id aktivnog predračuna
  const [selectedStavkaId, setSelectedStavkaId] = useState<string | null>(null); // stavka prikazana u panelu analize
  const [normativQuery, setNormativQuery] = useState(""); // tekst pretrage normativa u sidebaru
  const [prikaziPretplatu, setPrikaziPretplatu] = useState(false); // da li je otvoren paywall dijalog

  // Bootstrap: pri prvom ulasku pokušaj učitati predračun iz prethodne sesije
  // (id iz sessionStorage); ako ga nema ili više ne postoji na serveru, kreiraj nov.
  const bootstrap = useQuery({
    queryKey: ["javni-bootstrap"],
    queryFn: async () => {
      const postojeciId = sessionStorage.getItem(SESSION_KLJUC);
      if (postojeciId) {
        try {
          return await api.javni.getPredracun(postojeciId);
        } catch {
          // id iz prethodne sesije više ne postoji - napravi nov
        }
      }
      return api.javni.createPredracun();
    },
  });

  // Kad bootstrap vrati predračun: zapamti id, upiši ga u sessionStorage i
  // ubaci podatke u React Query keš (da ih useJavniPredracunQuery odmah ima).
  useEffect(() => {
    if (bootstrap.data) {
      setPredracunId(bootstrap.data.id);
      sessionStorage.setItem(SESSION_KLJUC, bootstrap.data.id);
      qc.setQueryData(["javni-predracun", bootstrap.data.id], bootstrap.data);
    }
  }, [bootstrap.data, qc]);

  const predracunQuery = useJavniPredracunQuery(predracunId);
  const predracun = predracunQuery.data;

  // Ako je selektovana stavka u međuvremenu obrisana (npr. nakon reorder/brisanja),
  // poništi selekciju da panel analize ne pokazuje nepostojeću stavku.
  useEffect(() => {
    if (predracun && selectedStavkaId && !predracun.stavke.some((s) => s.id === selectedStavkaId)) {
      setSelectedStavkaId(null);
    }
  }, [predracun, selectedStavkaId]);

  const { updateHeader, addNormativ, addRucna, updateStavka, removeStavka, reorderStavke } =
    useJavniPredracunMutations(predracunId, () => setPrikaziPretplatu(true));

  // Trenutni broj pozicija i da li je dostignut besplatni limit (za prikaz brojača i paywalla).
  const brojStavki = predracun?.stavke.length ?? 0;
  const dostignutLimit = brojStavki >= JAVNI_MAX_STAVKI;

  /** Dodavanje pozicije uz provjeru limita - ako je dostignut, odmah pokaži paywall. */
  function dodajNormativ(sifra: string) {
    if (dostignutLimit) {
      setPrikaziPretplatu(true);
      return;
    }
    addNormativ.mutate({ sifra, kolicina: "1" });
  }

  function dodajRucnu(data: { opis: string; jedinica: string; grupaRadova: string; kolicina: string; jedinicnaCijena: string }) {
    if (dostignutLimit) {
      setPrikaziPretplatu(true);
      return;
    }
    addRucna.mutate(data);
  }

  // "Počni ispočetka": kreira potpuno nov prazan javni predračun i zamijeni tekući.
  const pocniIspocetka = useMutation({
    mutationFn: () => api.javni.createPredracun(),
    onSuccess: (data) => {
      qc.setQueryData(["javni-predracun", data.id], data);
      sessionStorage.setItem(SESSION_KLJUC, data.id);
      setPredracunId(data.id);
      setSelectedStavkaId(null);
      toast.success("Novi predračun je spreman.");
    },
    onError: (e) => toast.error(porukaGreske(e)),
  });

  // Objekat selektovane stavke (za panel analize) i zbirni indikator učitavanja.
  const selektovanaStavka = predracun?.stavke.find((s) => s.id === selectedStavkaId) ?? null;
  const ucitavanje = bootstrap.isLoading || predracunQuery.isLoading;

  if (bootstrap.isError) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md rounded-lg border bg-card p-6 text-center">
          <p className="mb-2 font-semibold text-destructive">Greška prilikom učitavanja</p>
          <p className="text-sm text-muted-foreground">{porukaGreske(bootstrap.error)}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b bg-card px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <HardHat className="h-6 w-6 text-primary" aria-hidden="true" />
          <span className="text-lg font-semibold tracking-tight">Predračun građevinskih radova</span>
        </Link>
        <Button variant="outline" onClick={() => pocniIspocetka.mutate()} disabled={pocniIspocetka.isPending}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Počni ispočetka
        </Button>
      </header>

      <main className="mx-auto w-full max-w-[1600px] flex-1 space-y-4 px-6 pt-6 pb-28">
        {ucitavanje || !predracun ? (
          <div className="space-y-4">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-900">
              <span>
                Ovo je samostalna procjena, bez prijave - nije sačuvana na serveru. Preuzmite PDF ili
                Excel kada završite.
              </span>
              <span
                className={
                  dostignutLimit
                    ? "shrink-0 font-semibold text-destructive"
                    : "shrink-0 font-medium text-blue-900/70"
                }
              >
                {brojStavki} / {JAVNI_MAX_STAVKI} pozicija
              </span>
            </div>
            <PredracunHeader predracun={predracun} updateHeader={updateHeader} javni />

            <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
              <NormativiSidebar
                query={normativQuery}
                onQueryChange={setNormativQuery}
                onOdaberi={dodajNormativ}
                ucitavanje={addNormativ.isPending}
                cijenePanelReadOnly
              />

              <div className="min-w-0 flex-1 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-muted-foreground">
                    Izaberite poziciju iz liste normativa lijevo, ili dodajte ručnu stavku.
                  </p>
                  <RucnaStavkaDialog onDodaj={dodajRucnu} ucitavanje={addRucna.isPending} />
                </div>
                <StavkeTable
                  predracun={predracun}
                  selectedStavkaId={selectedStavkaId}
                  onSelectStavka={setSelectedStavkaId}
                  onUpdateKolicina={(stavkaId, kolicina) => updateStavka.mutate({ stavkaId, data: { kolicina } })}
                  onRemoveStavka={(stavkaId) => removeStavka.mutate(stavkaId)}
                  onReorder={(stavke) => reorderStavke.mutate(stavke)}
                />
              </div>

              <AnalizaCijenePanel stavka={selektovanaStavka} />
            </div>
          </>
        )}
      </main>

      {predracun && <TotalsFooter predracunId={predracun.id} totals={predracun.totals} javni />}

      <PretplataDialog
        open={prikaziPretplatu}
        onOpenChange={setPrikaziPretplatu}
        limit={JAVNI_MAX_STAVKI}
      />
    </div>
  );
}
