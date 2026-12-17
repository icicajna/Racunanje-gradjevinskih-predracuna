import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, ListTree, Plus, Search } from "lucide-react";
import { api } from "@/api/client";
import { sentenceCase } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { CijenePanel } from "@/components/CijenePanel";
import { useNormativiSearch } from "@/hooks/useNormativiSearch";
import type { NormativSearchRezultat, StabloCvor } from "@/api/types";

interface NormativiSidebarProps {
  query: string;
  onQueryChange: (query: string) => void;
  onOdaberi: (sifra: string) => void;
  ucitavanje?: boolean;
  readOnly?: boolean;
  /** Javni (bez prijave) prikaz cijena - samo čitanje, bez izmjene/uvoza. */
  cijenePanelReadOnly?: boolean;
}

// --- redoslijed vrsta radova za grupisanje rezultata pretrage ------------
const KANONSKI_REDOSLIJED_GRUPA = [
  "ZEMLJANI RADOVI",
  "ZIDARSKI RADOVI",
  "BETONSKI RADOVI",
  "ARMIRAČKI RADOVI",
  "TESARSKI RADOVI",
  "ZAVRŠNI RADOVI",
  "NISKOGRADNJA",
  "MAŠINSKE INSTALACIJE",
  "ELEKTRO INSTALACIJE",
  "PROJEKTNA DOKUMENTACIJA",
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

/** Dugme koje otvara sljedeći nivo hijerarhije. */
function CvorDugme({
  naziv,
  broj,
  onClick,
}: {
  naziv: string;
  broj: number;
  onClick: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="group flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="min-w-0 flex-1 whitespace-normal break-words">{sentenceCase(naziv)}</span>
        <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
          {broj}
        </span>
        <ChevronRight
          className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary"
          aria-hidden="true"
        />
      </button>
    </li>
  );
}

/** Dugme za odabir konkretne pozicije (list hijerarhije ili rezultat pretrage). */
function PozicijaDugme({
  n,
  prikaziSifru,
  disabled,
  onClick,
}: {
  n: NormativSearchRezultat;
  prikaziSifru?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className="group flex w-full items-start gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
      >
        <Plus
          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-primary"
          aria-hidden="true"
        />
        <span className="min-w-0">
          <span className="block whitespace-normal break-words">
            {prikaziSifru && (
              <span className="font-mono text-xs text-muted-foreground">{n.sifra} </span>
            )}
            {n.naziv.trim()}
          </span>
        </span>
      </button>
    </li>
  );
}

function ListaSkeleton() {
  return (
    <div className="space-y-2 p-2">
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-8 w-5/6" />
      <Skeleton className="h-8 w-full" />
    </div>
  );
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

  // Putanja kroz hijerarhiju (drill-down). null = taj nivo još nije izabran.
  const [vrsta, setVrsta] = useState<string | null>(null);
  const [poglavlje, setPoglavlje] = useState<string | null>(null);
  const [grupa, setGrupa] = useState<string | null>(null);

  const pretragaAktivna = query.trim().length > 0;

  // Prečica "/" fokusira pretragu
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

  // --- podaci za pretragu (ravni prikaz) ---------------------------------
  const { data: rezultati, isLoading: pretragaLoading } = useNormativiSearch(query);
  const grupePretrage = useMemo(() => grupisiNormative(rezultati ?? []), [rezultati]);

  // --- podaci za drill-down ----------------------------------------------
  const vrsteQ = useQuery({
    queryKey: ["nz", "vrste"],
    queryFn: () => api.normativiVrste(),
    enabled: !pretragaAktivna && vrsta === null,
    staleTime: 5 * 60_000,
  });
  const poglavljaQ = useQuery({
    queryKey: ["nz", "poglavlja", vrsta],
    queryFn: () => api.normativiPoglavlja(vrsta!),
    enabled: !pretragaAktivna && vrsta !== null && poglavlje === null,
    staleTime: 5 * 60_000,
  });
  const grupeQ = useQuery({
    queryKey: ["nz", "grupe", vrsta, poglavlje],
    queryFn: () => api.normativiGrupe(vrsta!, poglavlje!),
    enabled: !pretragaAktivna && vrsta !== null && poglavlje !== null && grupa === null,
    staleTime: 5 * 60_000,
  });
  const operacijeQ = useQuery({
    queryKey: ["nz", "operacije", vrsta, poglavlje, grupa],
    queryFn: () => api.normativiOperacije(vrsta!, poglavlje!, grupa!),
    enabled: !pretragaAktivna && vrsta !== null && poglavlje !== null && grupa !== null,
    staleTime: 5 * 60_000,
  });

  function resetSve() {
    setVrsta(null);
    setPoglavlje(null);
    setGrupa(null);
  }

  // breadcrumb stavke (osim trenutnog nivoa)
  const mrvice: { labela: string; onClick: () => void }[] = [];
  if (vrsta !== null) {
    mrvice.push({
      labela: sentenceCase(vrsta),
      onClick: () => {
        setPoglavlje(null);
        setGrupa(null);
      },
    });
  }
  if (poglavlje !== null) {
    mrvice.push({ labela: sentenceCase(poglavlje), onClick: () => setGrupa(null) });
  }
  if (grupa !== null) {
    mrvice.push({ labela: sentenceCase(grupa), onClick: () => {} });
  }

  function nazad() {
    if (grupa !== null) setGrupa(null);
    else if (poglavlje !== null) setPoglavlje(null);
    else if (vrsta !== null) setVrsta(null);
  }

  const naslovNivoa =
    grupa !== null ? "Pozicije" : poglavlje !== null ? "Grupe radova" : vrsta !== null ? "Poglavlja" : "Vrste radova";

  return (
    <aside
      className="flex w-full shrink-0 flex-col rounded-lg border bg-card lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)] lg:w-72"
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
            placeholder="Pretraži sve (prečica: /)"
            className="pl-8"
            autoComplete="off"
          />
        </div>
      </div>

      {/* Breadcrumb + nazad - samo u drill-down modu */}
      {!pretragaAktivna && vrsta !== null && (
        <div className="flex items-center gap-1.5 border-b px-2 py-2">
          <button
            type="button"
            onClick={nazad}
            className="flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Nazad na prethodni nivo"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Nazad
          </button>
          <nav aria-label="Putanja" className="min-w-0 flex-1">
            <ol className="flex flex-wrap items-center gap-x-1 gap-y-0.5 text-xs text-muted-foreground">
              <li>
                <button
                  type="button"
                  onClick={resetSve}
                  className="rounded px-1 hover:text-foreground hover:underline"
                >
                  Sve
                </button>
              </li>
              {mrvice.map((m, i) => {
                const zadnja = i === mrvice.length - 1;
                return (
                  <li key={i} className="flex min-w-0 items-center gap-1">
                    <ChevronRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {zadnja ? (
                      <span className="truncate font-medium text-foreground" title={m.labela}>
                        {m.labela}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={m.onClick}
                        className="max-w-[9rem] truncate rounded px-1 hover:text-foreground hover:underline"
                        title={m.labela}
                      >
                        {m.labela}
                      </button>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-2">
        {/* ----------------- MOD: PRETRAGA ----------------- */}
        {pretragaAktivna && (
          <>
            {pretragaLoading && <ListaSkeleton />}
            {!pretragaLoading && grupePretrage.length === 0 && (
              <p className="p-3 text-sm text-muted-foreground">Nema rezultata za ovu pretragu.</p>
            )}
            {!pretragaLoading &&
              grupePretrage.map(([grupaRadova, normativi]) => (
                <div key={grupaRadova} className="mb-3">
                  <h3 className="px-2 py-1 text-xs font-semibold tracking-wide text-muted-foreground">
                    {sentenceCase(grupaRadova)}
                  </h3>
                  <ul role="list">
                    {normativi.map((n) => (
                      <PozicijaDugme
                        key={n.id}
                        n={n}
                        prikaziSifru
                        disabled={ucitavanje || readOnly}
                        onClick={() => onOdaberi(n.sifra)}
                      />
                    ))}
                  </ul>
                </div>
              ))}
          </>
        )}

        {/* ----------------- MOD: DRILL-DOWN ----------------- */}
        {!pretragaAktivna && (
          <>
            <h3 className="px-2 py-1 text-xs font-semibold tracking-wide text-muted-foreground">
              {naslovNivoa}
            </h3>

            {/* Nivo 1: vrste radova */}
            {vrsta === null &&
              (vrsteQ.isLoading ? (
                <ListaSkeleton />
              ) : (
                <ul role="list">
                  {(vrsteQ.data ?? []).map((c: StabloCvor) => (
                    <CvorDugme key={c.kljuc} naziv={c.kljuc} broj={c.broj} onClick={() => setVrsta(c.kljuc)} />
                  ))}
                </ul>
              ))}

            {/* Nivo 2: poglavlja */}
            {vrsta !== null && poglavlje === null &&
              (poglavljaQ.isLoading ? (
                <ListaSkeleton />
              ) : (
                <ul role="list">
                  {(poglavljaQ.data ?? []).map((c: StabloCvor) => (
                    <CvorDugme key={c.kljuc} naziv={c.kljuc} broj={c.broj} onClick={() => setPoglavlje(c.kljuc)} />
                  ))}
                </ul>
              ))}

            {/* Nivo 3: grupe */}
            {vrsta !== null && poglavlje !== null && grupa === null &&
              (grupeQ.isLoading ? (
                <ListaSkeleton />
              ) : (
                <ul role="list">
                  {(grupeQ.data ?? []).map((c: StabloCvor) => (
                    <CvorDugme key={c.kljuc} naziv={c.kljuc} broj={c.broj} onClick={() => setGrupa(c.kljuc)} />
                  ))}
                </ul>
              ))}

            {/* Nivo 4: pozicije (listovi) */}
            {vrsta !== null && poglavlje !== null && grupa !== null &&
              (operacijeQ.isLoading ? (
                <ListaSkeleton />
              ) : (operacijeQ.data ?? []).length === 0 ? (
                <p className="p-3 text-sm text-muted-foreground">Nema pozicija u ovoj grupi.</p>
              ) : (
                <ul role="list">
                  {(operacijeQ.data ?? []).map((n) => (
                    <PozicijaDugme
                      key={n.id}
                      n={n}
                      disabled={ucitavanje || readOnly}
                      onClick={() => onOdaberi(n.sifra)}
                    />
                  ))}
                </ul>
              ))}
          </>
        )}
      </div>
    </aside>
  );
}
