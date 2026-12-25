// Hookovi za račune jednog predračuna: lista, izdavanje (iz situacije) i izmjena
// (npr. status plaćanja). Isti obrazac kao ostali hookovi (query + mutacije).
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "@/api/client";
import type { CreateRacunInput, UpdateRacunInput } from "@/api/types";

function porukaGreske(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  return "Došlo je do neočekivane greške. Pokušajte ponovo.";
}

export function useRacuniQuery(predracunId: string | null) {
  return useQuery({
    queryKey: ["racuni", predracunId],
    queryFn: () => api.racuni.listZaPredracun(predracunId as string),
    enabled: !!predracunId,
  });
}

export function useRacuniMutations(predracunId: string | null) {
  const qc = useQueryClient();

  const create = useMutation({
    mutationFn: ({ situacijaId, data }: { situacijaId: string; data: CreateRacunInput }) =>
      api.racuni.create(situacijaId, data),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["racuni", predracunId] });
      toast.success(`Račun ${data.broj} je izdat.`);
    },
    onError: (e) => toast.error(porukaGreske(e)),
  });

  const update = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateRacunInput }) => api.racuni.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["racuni", predracunId] });
      toast.success("Račun je ažuriran.");
    },
    onError: (e) => toast.error(porukaGreske(e)),
  });

  return { create, update };
}
