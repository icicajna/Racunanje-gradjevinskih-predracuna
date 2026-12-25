import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Sidebar } from "@/components/Sidebar";
import { ProjekatTabs } from "@/components/ProjekatTabs";
import { CijenaUpozorenje } from "@/components/CijenaUpozorenje";
import { PredracunHeader } from "@/components/PredracunHeader";
import { NormativiSidebar } from "@/components/NormativiSidebar";
import { RucnaStavkaDialog } from "@/components/RucnaStavkaDialog";
import { StavkeTable } from "@/components/StavkeTable";
import { AnalizaCijenePanel } from "@/components/AnalizaCijenePanel";
import { TotalsFooter } from "@/components/TotalsFooter";
import { PredracuniLista } from "@/components/PredracuniLista";
import { SituacijeView } from "@/components/SituacijeView";
import { RacuniView } from "@/components/RacuniView";
import { DnevnikView } from "@/components/DnevnikView";
import { ZaposleniciView } from "@/components/ZaposleniciView";
import { ProfilView } from "@/components/ProfilView";
import { Skeleton } from "@/components/ui/skeleton";
import { api, ApiError } from "@/api/client";
import { usePredracunMutations, usePredracunQuery } from "@/hooks/usePredracun";
import { useLogoutMutation } from "@/hooks/useAuth";

// Glavni ekran prijavljenog (firminog) dijela aplikacije. Drži koji je predračun
// otvoren i koji se "prikaz" gleda (predračun, lista projekata, situacije,
// računi, dnevnik, zaposlenici, profil), i slaže sve komponente oko toga.

// Mogući prikazi u glavnom dijelu (mijenjaju se klikom u Sidebaru/tabovima).
type Prikaz = "predracun" | "lista" | "situacije" | "racuni" | "dnevnik" | "zaposlenici" | "profil";

function porukaGreske(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  return "Došlo je do neočekivane greške. Pokušajte ponovo.";
}

export default function App() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const logout = useLogoutMutation();
  // Lokalno stanje ekrana: koji predračun je otvoren, koja je stavka označena
  // (za panel analize), tekst pretrage normativa i koji se prikaz gleda.
  const [predracunId, setPredracunId] = useState<string | null>(null);
  const [selectedStavkaId, setSelectedStavkaId] = useState<string | null>(null);
  const [normativQuery, setNormativQuery] = useState("");
  const [prikaz, setPrikaz] = useState<Prikaz>("predracun");

  // Pri prvom učitavanju: otvori zadnji predračun, a ako ga nema (prazna baza),
  // automatski napravi novi - da korisnik odmah ima s čim raditi.
  const bootstrap = useQuery({
    queryKey: ["bootstrap"],
    queryFn: async () => {
      const najnoviji = await api.getNajnovijiPredracun();
      return najnoviji ?? (await api.createPredracun());
    },
  });

  // Kad bootstrap dohvati predračun, zapamti njegov id i stavi ga u keš.
  useEffect(() => {
    if (bootstrap.data) {
      setPredracunId(bootstrap.data.id);
      qc.setQueryData(["predracun", bootstrap.data.id], bootstrap.data);
    }
  }, [bootstrap.data, qc]);

  const predracunQuery = usePredracunQuery(predracunId);
  const predracun = predracunQuery.data;

  // Ako označena stavka nestane (npr. obrisana), poništi selekciju da panel
  // analize ne pokazuje nešto čega više nema.
  useEffect(() => {
    if (predracun && selectedStavkaId && !predracun.stavke.some((s) => s.id === selectedStavkaId)) {
      setSelectedStavkaId(null);
    }
  }, [predracun, selectedStavkaId]);

  const { updateHeader, addNormativ, addRucna, updateStavka, removeStavka, reorderStavke, izdaj, vratiUIzradu } =
    usePredracunMutations(predracunId);

  // Odjava: pozovi odjavu pa vrati korisnika na početnu stranicu.
  const odjava = () =>
    logout.mutate(undefined, { onSuccess: () => navigate("/", { replace: true }) });

  // Kreiranje novog predračuna iz Sidebara: napravi, otvori ga i pređi na prikaz.
  const noviPredracun = useMutation({
    mutationFn: () => api.createPredracun(),
    onSuccess: (data) => {
      qc.setQueryData(["predracun", data.id], data);
      setPredracunId(data.id);
      setSelectedStavkaId(null);
      setPrikaz("predracun");
      toast.success(`Kreiran je novi predračun ${data.broj}.`);
    },
    onError: (e) => toast.error(porukaGreske(e)),
  });

  // Izvedene vrijednosti: označena stavka (objekat), je li se nešto učitava i
  // je li predračun izdat (zaključan) - od čega zavisi je li interfejs "read-only".
  const selektovanaStavka = predracun?.stavke.find((s) => s.id === selectedStavkaId) ?? null;
  const ucitavanje = bootstrap.isLoading || predracunQuery.isLoading;
  const izdat = predracun?.status === "IZDAT";

  // Ako bootstrap padne (npr. server nedostupan), prikaži urednu poruku umjesto praznog ekrana.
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

  // Raspored: lijevo fiksni Sidebar, desno glavni sadržaj koji se mijenja prema
  // "prikaz". Dole fiksni TotalsFooter (ukupni iznosi) samo na prikazu predračuna.
  return (
    <div className="min-h-screen">
      <Sidebar
        active={
          prikaz === "lista"
            ? "lista"
            : prikaz === "zaposlenici"
              ? "zaposlenici"
              : prikaz === "profil"
                ? "profil"
                : null
        }
        onNoviPredracun={() => noviPredracun.mutate()}
        onProjekti={() => setPrikaz("lista")}
        onZaposlenici={() => setPrikaz("zaposlenici")}
        onProfil={() => setPrikaz("profil")}
        onOdjava={odjava}
        ucitavanje={noviPredracun.isPending}
      />

      <div className="ml-60 flex min-h-screen min-w-0 flex-col">
        <main className="mx-auto w-full max-w-[1600px] flex-1 space-y-4 px-6 pt-6 pb-28">
          {prikaz === "lista" ? (
            <PredracuniLista
              onOdaberi={(id) => {
                setPredracunId(id);
                setSelectedStavkaId(null);
                setPrikaz("predracun");
              }}
            />
          ) : prikaz === "zaposlenici" ? (
            <ZaposleniciView onNazad={() => setPrikaz("predracun")} />
          ) : prikaz === "profil" ? (
            <ProfilView onNazad={() => setPrikaz("predracun")} onOdjava={odjava} />
          ) : ucitavanje || !predracun ? (
            <div className="space-y-4">
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
          ) : (
            <>
              <ProjekatTabs active={prikaz} onChange={setPrikaz} />
              {prikaz === "situacije" ? (
                <SituacijeView predracun={predracun} onNazad={() => setPrikaz("predracun")} />
              ) : prikaz === "racuni" ? (
                <RacuniView predracun={predracun} onNazad={() => setPrikaz("predracun")} />
              ) : prikaz === "dnevnik" ? (
                <DnevnikView predracun={predracun} onNazad={() => setPrikaz("predracun")} />
              ) : (
                <>
                  <PredracunHeader
                    predracun={predracun}
                    updateHeader={updateHeader}
                    izdaj={izdaj}
                    vratiUIzradu={vratiUIzradu}
                  />
                  <CijenaUpozorenje />

                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                    <NormativiSidebar
                      query={normativQuery}
                      onQueryChange={setNormativQuery}
                      onOdaberi={(sifra) => addNormativ.mutate({ sifra, kolicina: "1" })}
                      ucitavanje={addNormativ.isPending}
                      readOnly={izdat}
                    />

                    <div className="min-w-0 flex-1 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm text-muted-foreground">
                          Izaberite poziciju iz liste normativa lijevo, ili dodajte ručnu stavku.
                        </p>
                        <RucnaStavkaDialog
                          onDodaj={(data) => addRucna.mutate(data)}
                          ucitavanje={addRucna.isPending}
                          readOnly={izdat}
                        />
                      </div>
                      <StavkeTable
                        predracun={predracun}
                        selectedStavkaId={selectedStavkaId}
                        onSelectStavka={setSelectedStavkaId}
                        onUpdateKolicina={(stavkaId, kolicina) => updateStavka.mutate({ stavkaId, data: { kolicina } })}
                        onRemoveStavka={(stavkaId) => removeStavka.mutate(stavkaId)}
                        onReorder={(stavke) => reorderStavke.mutate(stavke)}
                        readOnly={izdat}
                      />
                    </div>

                    <AnalizaCijenePanel stavka={selektovanaStavka} />
                  </div>
                </>
              )}
            </>
          )}
        </main>

        {prikaz === "predracun" && predracun && (
          <TotalsFooter predracunId={predracun.id} totals={predracun.totals} />
        )}
      </div>
    </div>
  );
}
