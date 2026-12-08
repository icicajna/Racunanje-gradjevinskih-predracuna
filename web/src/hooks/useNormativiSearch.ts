import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";

export function useNormativiSearch(query: string) {
  const [debounced, setDebounced] = useState(query);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 200);
    return () => clearTimeout(t);
  }, [query]);

  return useQuery({
    queryKey: ["normativi-search", debounced],
    queryFn: () => api.searchNormativi(debounced),
    staleTime: 30_000,
  });
}
