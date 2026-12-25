import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import type { StatusPredracuna } from "@/api/types";

// Dohvat liste projekata (predračuna), opciono filtrirane po statusu. Ključ
// uključuje status (ili "SVI") da se liste različitih filtera zasebno kešira.
export function usePredracuniListaQuery(status?: StatusPredracuna) {
  return useQuery({
    queryKey: ["predracuni-lista", status ?? "SVI"],
    queryFn: () => api.listPredracuni(status),
  });
}
