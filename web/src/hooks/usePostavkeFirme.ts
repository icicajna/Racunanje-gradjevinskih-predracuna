// Hookovi za Postavke firme (podaci izdavača za račun). Čitanje (GET) i
// čuvanje (PUT upsert). Na uspjeh upisa osvježi keš da forma odmah vidi nove podatke.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import type { UpsertPostavkeFirmeInput } from "@/api/types";

export function usePostavkeFirmeQuery() {
  return useQuery({
    queryKey: ["postavke-firme"],
    queryFn: () => api.postavke.get(),
    staleTime: 60_000,
  });
}

export function usePostavkeFirmeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: UpsertPostavkeFirmeInput) => api.postavke.upsert(data),
    onSuccess: (postavke) => {
      qc.setQueryData(["postavke-firme"], postavke);
    },
  });
}
