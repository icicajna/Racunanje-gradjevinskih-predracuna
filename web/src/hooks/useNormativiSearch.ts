import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import type { NormativiOpseg } from "@/api/types";

// Pretraga normativa s "debounce"-om: ne šalje zahtjev na svako slovo, nego
// sačeka 200ms tišine u kucanju. Opcioni `opseg` ograničava pretragu na granu
// hijerarhije (vrsta/poglavlje/grupa) - mijenja se odmah (nije debounce-an) i
// ulazi u queryKey, pa se rezultati osvježe čim se promijeni opseg.
export function useNormativiSearch(query: string, opseg?: NormativiOpseg) {
  // "debounced" je odgođena kopija upita koja se mijenja tek nakon pauze.
  const [debounced, setDebounced] = useState(query);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 200); // zakaži ažuriranje za 200ms
    return () => clearTimeout(t); // ako korisnik nastavi kucati, otkaži prethodni tajmer
  }, [query]);

  // Opseg raščlanjen u queryKey (stabilni primitivi umjesto objekta).
  const vrsta = opseg?.vrsta ?? null;
  const poglavlje = opseg?.poglavlje ?? null;
  const grupe = opseg?.grupe ?? null;

  // Pretraga ide tek za "smireni" upit; rezultati se kešira 30s.
  return useQuery({
    queryKey: ["normativi-search", debounced, vrsta, poglavlje, grupe],
    queryFn: () => api.searchNormativi(debounced, opseg),
    staleTime: 30_000,
  });
}
