import { useEffect, useMemo, useRef } from "react";
import { ListTree, Plus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { CijenePanel } from "@/components/CijenePanel";
import { useNormativiSearch } from "@/hooks/useNormativiSearch";
import type { NormativSearchRezultat } from "@/api/types";

interface NormativiSidebarProps {
  query: string;
  onQueryChange: (query: string) => void;
  onOdaberi: (sifra: string) => void;
  ucitavanje?: boolean;
  readOnly?: boolean;
  /** Javni (bez prijave) prikaz cijena - samo čitanje, bez izmjene/uvoza. */
  cijenePanelReadOnly?: boolean;
}

const KANONSKI_REDOSLIJED_GRUPA = [
  "Zemljani radovi",
  "Betonski radovi",
  "Armirački radovi",
  "Zidarski radovi",
  "Malterski radovi",
  "Keramičarski radovi",
  "Hidroizolacija",
];

function poredakGrupa(a: string, b: string): number {
  const ia = KANONSKI_REDOSLIJED_GRUPA.indexOf(a);
  const ib = KANONSKI_REDOSLIJED_GRUPA.indexOf(b);
  if (ia === -1 && ib === -1) return a.localeCompare(b, "bs");
  if (ia === -1) return 1;
  if (ib === -1) return -1;
  return ia - ib;
}

function grupisiNormative(lista: NormativSearchRezultat[]): [string, NormativSearchRezultat[]][] {
  const mapa = new Map<string, NormativSearchRezultat[]>();
  for (const n of lista) {
    const grupa = mapa.get(n.grupaRadova) ?? [];
    grupa.push(n);
    mapa.set(n.grupaRadova, grupa);
  }
  return Array.from(mapa.entries()).sort(([a], [b]) => poredakGrupa(a, b));
}

export function NormativiSidebar({
  query,
  onQueryChange,
  onOdaberi,
  ucitavanje,
  readOnly,
  cijenePanelReadOnly,
}: NormativiSidebarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { data: rezultati, isLoading, isFetching } = useNormativiSearch(query);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "/") return;
      const target = e.target as HTMLElement | null;
      const uPolju =
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if (uPolju) return;
      e.preventDefault();
      inputRef.current?.focus();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const grupe = useMemo(() => grupisiNormative(rezultati ?? []), [rezultati]);

  return (
    <aside
      className="flex w-full shrink-0 flex-col rounded-lg border bg-card lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)] lg:w-52"
      aria-label="Pregled i pretraga normativa"
    >
      <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <ListTree className="h-4 w-4 text-primary" aria-hidden="true" />
          <h2 className="text-sm font-semibold">Normativi</h2>
        </div>
        <CijenePanel readOnly={cijenePanelReadOnly} />
      </div>

      <div className="border-b p-3">
        <label htmlFor="normativi-pretraga" className="sr-only">
          Pretraži normative po šifri ili nazivu
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="normativi-pretraga"
            ref={inputRef}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Pretraži (prečica: /)"
            className="pl-8"
            autoComplete="off"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {isLoading && (
          <div className="space-y-2 p-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        )}

        {!isLoading && grupe.length === 0 && (
          <p className="p-3 text-sm text-muted-foreground">Nema rezultata za ovu pretragu.</p>
        )}

        {!isLoading &&
          grupe.map(([grupaRadova, normativi]) => (
            <div key={grupaRadova} className="mb-3">
              <h3 className="px-2 py-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {grupaRadova}
              </h3>
              <ul role="list">
                {normativi.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      disabled={ucitavanje || readOnly}
                      onClick={() => onOdaberi(n.sifra)}
                      className="group flex w-full items-start gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
                    >
                      <Plus
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-primary"
                        aria-hidden="true"
                      />
                      <span className="min-w-0">
                        <span className="block truncate">
                          <span className="font-mono text-xs text-muted-foreground">{n.sifra}</span>{" "}
                          {n.naziv}
                        </span>
                        <span className="text-xs text-muted-foreground">JM: {n.jedinica}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}

        {isFetching && !isLoading && (
          <p className="px-3 py-1 text-xs text-muted-foreground">Pretraga…</p>
        )}
      </div>
    </aside>
  );
}
