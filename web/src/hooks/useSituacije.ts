// Hookovi za situacije jednog predračuna: lista, kreiranje i brisanje. Nakon
// izmjene se ["situacije", predracunId] "invalidira" (označi zastarjelim) pa
// React Query sam povuče osvježenu listu.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "@/api/client";
import type { CreateSituacijaInput } from "@/api/types";

function porukaGreske(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  return "Došlo je do neočekivane greške. Pokušajte ponovo.";
}

export function useSituacijeQuery(predracunId: string | null) {
  return useQuery({
    queryKey: ["situacije", predracunId],
    queryFn: () => api.listSituacije(predracunId as string),
    enabled: !!predracunId,
  });
}

export function useSituacijeMutations(predracunId: string | null) {
  const qc = useQueryClient();

  const create = useMutation({
    mutationFn: (data: CreateSituacijaInput) => api.createSituacija(predracunId as string, data),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["situacije", predracunId] });
      toast.success(
        `${data.tip === "OKONCANA" ? "Okončana" : "Privremena"} situacija br. ${data.broj} je kreirana.`,
      );
    },
    onError: (e) => toast.error(porukaGreske(e)),
  });

  const remove = useMutation({
    mutationFn: (situacijaId: string) => api.deleteSituacija(situacijaId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["situacije", predracunId] });
      toast.success("Situacija je obrisana.");
    },
    onError: (e) => toast.error(porukaGreske(e)),
  });

  return { create, remove };
}
