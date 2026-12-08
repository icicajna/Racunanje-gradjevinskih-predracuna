import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "@/api/client";
import type { CreateDnevnikUnosInput } from "@/api/types";

function porukaGreske(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  return "Došlo je do neočekivane greške. Pokušajte ponovo.";
}

export function useDnevnikQuery(predracunId: string | null) {
  return useQuery({
    queryKey: ["dnevnik", predracunId],
    queryFn: () => api.dnevnik.listZaPredracun(predracunId as string),
    enabled: !!predracunId,
  });
}

export function useDnevnikMutations(predracunId: string | null) {
  const qc = useQueryClient();

  const create = useMutation({
    mutationFn: (data: CreateDnevnikUnosInput) => api.dnevnik.create(predracunId as string, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dnevnik", predracunId] });
      toast.success("Unos u dnevnik je dodan.");
    },
    onError: (e) => toast.error(porukaGreske(e)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.dnevnik.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dnevnik", predracunId] });
      toast.success("Unos je obrisan.");
    },
    onError: (e) => toast.error(porukaGreske(e)),
  });

  return { create, remove };
}
