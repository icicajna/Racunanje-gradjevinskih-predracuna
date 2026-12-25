// Hookovi za prijavu/odjavu. "useQuery" služi za ČITANJE podataka (ko je
// prijavljen), a "useMutation" za RADNJE koje mijenjaju stanje (prijava, odjava,
// promjena lozinke). queryClient (qc) je keš - u njemu držimo trenutnog korisnika
// pod ključem ["auth"], pa cijela aplikacija odmah zna da li je neko prijavljen.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/api/client";

// Dohvati trenutno prijavljenog korisnika (GET /auth/ja). Rezultat se kešira
// 60s. retry:false i throwOnError:false jer je 401 ("niko nije prijavljen")
// normalno stanje, ne greška koju treba prikazivati.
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

// Prijava. Na uspjeh odmah upiši korisnika u keš ["auth"] (bez novog poziva),
// pa se interfejs istog trena ponaša kao "prijavljen".
export function useLoginMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ email, lozinka }: { email: string; lozinka: string }) => api.auth.prijava(email, lozinka),
    onSuccess: (zaposlenik) => {
      qc.setQueryData(["auth"], zaposlenik);
    },
  });
}

// Promjena lozinke (zaposlenik mijenja svoju). Ne dira keš - samo poziv servera.
export function useChangePasswordMutation() {
  return useMutation({
    mutationFn: ({ staraLozinka, novaLozinka }: { staraLozinka: string; novaLozinka: string }) =>
      api.auth.promijeniLozinku(staraLozinka, novaLozinka),
  });
}

// Odjava. Očisti korisnika iz keša (["auth"] = null) i cijeli keš (qc.clear()),
// da ne ostanu tuđi podaci nakon odjave.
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

// Pretvara uhvaćenu grešku u tekst za korisnika: ako je naša ApiError (ima
// poruku sa servera), prikaži tu poruku; inače generička rečenica.
export function porukaGreske(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  return "Došlo je do neočekivane greške. Pokušajte ponovo.";
}
