import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import type { StatusPredracuna } from "@/api/types";

export function usePredracuniListaQuery(status?: StatusPredracuna) {
  return useQuery({
    queryKey: ["predracuni-lista", status ?? "SVI"],
    queryFn: () => api.listPredracuni(status),
  });
}
