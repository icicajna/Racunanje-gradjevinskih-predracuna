// Verzija usePredracun hookova za JAVNI alat (pojedinci, bez prijave). Gotovo
// isto, uz dvije razlike: zove api.javni.* rute i, kad se dostigne limit od 20
// pozicija (HTTP 402), umjesto obične greške pozove paywall (onLimit).
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "@/api/client";
import type { PredracunDto } from "@/api/types";

function porukaGreske(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  return "Došlo je do neočekivane greške. Pokušajte ponovo.";
}

export function useJavniPredracunQuery(id: string | null) {
  return useQuery({
    queryKey: ["javni-predracun", id],
    queryFn: () => api.javni.getPredracun(id as string),
    enabled: !!id,
  });
}

/** Isto kao usePredracunMutations, ali za javne (bez prijave) predračune - bez izdaj/vrati-u-izradu. */
export function useJavniPredracunMutations(id: string | null, onLimit?: () => void) {
  const qc = useQueryClient();

  const napuniKes = (data: PredracunDto) => {
    qc.setQueryData(["javni-predracun", data.id], data);
  };

  /** HTTP 402 = dostignut limit besplatne verzije: pozovi paywall umjesto toasta. */
  const obradiDodavanjeGreske = (e: unknown) => {
    if (e instanceof ApiError && e.statusCode === 402) {
      onLimit?.();
      return;
    }
    toast.error(porukaGreske(e));
  };

  const updateHeader = useMutation({
    mutationFn: (data: Partial<{ nazivObjekta: string; investitor: string; datum: string; koeficijent: string }>) =>
      api.javni.updatePredracun(id as string, data),
    onSuccess: napuniKes,
    onError: (e) => toast.error(porukaGreske(e)),
  });

  const addNormativ = useMutation({
    mutationFn: ({ sifra, kolicina }: { sifra: string; kolicina: string }) =>
      api.javni.addStavkaIzNormativa(id as string, sifra, kolicina),
    onSuccess: (data) => {
      napuniKes(data);
      toast.success("Pozicija je dodana.");
    },
    onError: obradiDodavanjeGreske,
  });

  const addRucna = useMutation({
    mutationFn: (data: { opis: string; jedinica: string; grupaRadova: string; kolicina: string; jedinicnaCijena: string }) =>
      api.javni.addRucnaStavka(id as string, data),
    onSuccess: (data) => {
      napuniKes(data);
      toast.success("Ručna stavka je dodana.");
    },
    onError: obradiDodavanjeGreske,
  });

  const updateStavka = useMutation({
    mutationFn: ({ stavkaId, data }: { stavkaId: string; data: Partial<{ kolicina: string; jedinicnaCijena: string }> }) =>
      api.javni.updateStavka(id as string, stavkaId, data),
    onSuccess: napuniKes,
    onError: (e) => toast.error(porukaGreske(e)),
  });

  const removeStavka = useMutation({
    mutationFn: (stavkaId: string) => api.javni.removeStavka(id as string, stavkaId),
    onSuccess: (data) => {
      napuniKes(data);
      toast.success("Stavka je obrisana.");
    },
    onError: (e) => toast.error(porukaGreske(e)),
  });

  const reorderStavke = useMutation({
    mutationFn: (stavke: { id: string; rb: number }[]) => api.javni.reorderStavke(id as string, stavke),
    onSuccess: napuniKes,
    onError: (e) => toast.error(porukaGreske(e)),
  });

  return { updateHeader, addNormativ, addRucna, updateStavka, removeStavka, reorderStavke };
}
