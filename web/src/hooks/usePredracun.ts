import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "@/api/client";
import type { PredracunDto } from "@/api/types";

function porukaGreske(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  return "Došlo je do neočekivane greške. Pokušajte ponovo.";
}

export function usePredracunQuery(id: string | null) {
  return useQuery({
    queryKey: ["predracun", id],
    queryFn: () => api.getPredracun(id as string),
    enabled: !!id,
  });
}

export function usePredracunMutations(id: string | null) {
  const qc = useQueryClient();

  const napuniKes = (data: PredracunDto) => {
    qc.setQueryData(["predracun", data.id], data);
  };

  const updateHeader = useMutation({
    mutationFn: (data: Partial<{ nazivObjekta: string; investitor: string; datum: string; koeficijent: string }>) =>
      api.updatePredracun(id as string, data),
    onSuccess: napuniKes,
    onError: (e) => toast.error(porukaGreske(e)),
  });

  const addNormativ = useMutation({
    mutationFn: ({ sifra, kolicina }: { sifra: string; kolicina: string }) =>
      api.addStavkaIzNormativa(id as string, sifra, kolicina),
    onSuccess: (data) => {
      napuniKes(data);
      toast.success("Pozicija je dodana.");
    },
    onError: (e) => toast.error(porukaGreske(e)),
  });

  const addRucna = useMutation({
    mutationFn: (data: { opis: string; jedinica: string; grupaRadova: string; kolicina: string; jedinicnaCijena: string }) =>
      api.addRucnaStavka(id as string, data),
    onSuccess: (data) => {
      napuniKes(data);
      toast.success("Ručna stavka je dodana.");
    },
    onError: (e) => toast.error(porukaGreske(e)),
  });

  const updateStavka = useMutation({
    mutationFn: ({ stavkaId, data }: { stavkaId: string; data: Partial<{ kolicina: string; jedinicnaCijena: string }> }) =>
      api.updateStavka(id as string, stavkaId, data),
    onSuccess: napuniKes,
    onError: (e) => toast.error(porukaGreske(e)),
  });

  const removeStavka = useMutation({
    mutationFn: (stavkaId: string) => api.removeStavka(id as string, stavkaId),
    onSuccess: (data) => {
      napuniKes(data);
      toast.success("Stavka je obrisana.");
    },
    onError: (e) => toast.error(porukaGreske(e)),
  });

  const reorderStavke = useMutation({
    mutationFn: (stavke: { id: string; rb: number }[]) => api.reorderStavke(id as string, stavke),
    onSuccess: napuniKes,
    onError: (e) => toast.error(porukaGreske(e)),
  });

  const izdaj = useMutation({
    mutationFn: () => api.izdajPredracun(id as string),
    onSuccess: (data) => {
      napuniKes(data);
      toast.success(`Predračun ${data.broj} je izdat i zaključan za izmjene.`);
    },
    onError: (e) => toast.error(porukaGreske(e)),
  });

  const vratiUIzradu = useMutation({
    mutationFn: () => api.vratiUIzraduPredracun(id as string),
    onSuccess: (data) => {
      napuniKes(data);
      toast.success(`Predračun ${data.broj} je vraćen u izradu.`);
    },
    onError: (e) => toast.error(porukaGreske(e)),
  });

  return {
    updateHeader,
    addNormativ,
    addRucna,
    updateStavka,
    removeStavka,
    reorderStavke,
    izdaj,
    vratiUIzradu,
  };
}
