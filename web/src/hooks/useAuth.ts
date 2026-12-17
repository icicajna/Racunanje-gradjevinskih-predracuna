import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/api/client";

export function useAuthQuery() {
  return useQuery({
    queryKey: ["auth"],
    queryFn: () => api.auth.ja(),
    retry: false,
    staleTime: 60_000,
    // 401 je očekivano stanje "niko nije prijavljen", ne greška koju treba prijaviti.
    throwOnError: false,
  });
}

export function useLoginMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ email, lozinka }: { email: string; lozinka: string }) => api.auth.prijava(email, lozinka),
    onSuccess: (zaposlenik) => {
      qc.setQueryData(["auth"], zaposlenik);
    },
  });
}

export function useChangePasswordMutation() {
  return useMutation({
    mutationFn: ({ staraLozinka, novaLozinka }: { staraLozinka: string; novaLozinka: string }) =>
      api.auth.promijeniLozinku(staraLozinka, novaLozinka),
  });
}

export function useLogoutMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.auth.odjava(),
    onSuccess: () => {
      qc.setQueryData(["auth"], null);
      qc.clear();
    },
  });
}

export function porukaGreske(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  return "Došlo je do neočekivane greške. Pokušajte ponovo.";
}
