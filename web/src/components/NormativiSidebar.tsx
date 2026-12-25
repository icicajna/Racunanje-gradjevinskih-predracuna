import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Globe, ListTree, Plus, Search, X } from "lucide-react";
import { api } from "@/api/client";
import { sentenceCase } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { CijenePanel } from "@/components/CijenePanel";
import { useNormativiSearch } from "@/hooks/useNormativiSearch";
import type { NormativiOpseg, NormativSearchRezultat, StabloCvor } from "@/api/types";

// Lijevi panel za pronalazak pozicija iz šifarnika. Pretraga je UVIJEK dostupna,
// a prazno polje prikazuje hijerarhiju (drill-down). Kad je izabrana grana
// (vrsta/poglavlje/grupa), pretraga se podrazumijevano ograničava na TU granu;
// postoji opcija da se proširi na cijeli šifarnik. Rezultati pretrage prikazuju
// punu putanju (Vrsta › Poglavlje › Grupa) da se odmah vidi gdje pozicija pripada.

// Puna hijerarhijska putanja pozicije (za prikaz u rezultatima pretrage).
function putanjaCvora(n: NormativSearchRezultat): string {
  return [n.grupaRadova, n.poglavlje, n.grupe]
    .filter((x): x is string => !!x && x.trim().length > 0)
    .map((x) => sentenceCase(x))
    .join(" › ");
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
  putanja,
  disabled,
  onClick,
}: {
  n: NormativSearchRezultat;
  prikaziSifru?: boolean;
  putanja?: string;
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
          {putanja && (
            <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
              {putanja}
            </span>
          )}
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

interface NormativiSidebarProps {
  query: string; // trenutni tekst pretrage (drži ga App)
  onQueryChange: (query: string) => void;
  onOdaberi: (sifra: string) => void; // poziva se kad se izabere pozicija
  ucitavanje?: boolean; // dodavanje u toku (onemogući dugmad)
  readOnly?: boolean; // izdat predračun - ne može se dodavati
  /** Javni (bez prijave) prikaz cijena - samo čitanje, bez izmjene/uvoza. */
  cijenePanelReadOnly?: boolean;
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

  // Putanja kroz hijerarhiju (= opseg pretrage). null = taj nivo nije izabran.
  const [vrsta, setVrsta] = useState<string | null>(null);
  const [poglavlje, setPoglavlje] = useState<string | null>(null);
  const [grupa, setGrupa] = useState<string | null>(null);
  // Da li pretraga ignoriše opseg i traži po cijelom šifarniku.
  const [opsegSvuda, setOpsegSvuda] = useState(false);

  const pretragaAktivna = query.trim().length > 0;
  const imaOpseg = vrsta !== null; // izabrana je bar vrsta rada
  // Opseg se primjenjuje samo ako nije uključeno "cijeli šifarnik".
  const opsegAktivan = imaOpseg && !opsegSvuda;
  const opsegZaPretragu: NormativiOpseg | undefined = opsegAktivan
    ? { vrsta: vrsta ?? undefined, poglavlje: poglavlje ?? undefined, grupe: grupa ?? undefined }
    : undefined;

  // Kad se promijeni grana, vrati se na podrazumijevano (pretraga unutar grane).
  useEffect(() => {
    setOpsegSvuda(false);
  }, [vrsta, poglavlje, grupa]);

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

  // --- podaci za pretragu (ravni prikaz s punom putanjom) ------------------
  const { data: rezultati, isLoading: pretragaLoading } = useNormativiSearch(
    query,
    opsegZaPretragu,
  );

  // --- podaci za drill-down ----------------------------------------------
  // Četiri upita, po jedan za svaki nivo. "enabled" uslovi osiguravaju da se
  // svaki nivo dohvati TEK kad treba (npr. poglavlja tek kad je izabrana vrsta,
  // a nijedan dok je pretraga aktivna). staleTime 5min jer se šifarnik rijetko mijenja.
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

  // Ukloni pojedinačni filter (nivo) - briše taj nivo I sve niže (hijerarhija).
  function ukloniNivo(nivo: "vrsta" | "poglavlje" | "grupa") {
    if (nivo === "vrsta") resetSve();
    else if (nivo === "poglavlje") {
      setPoglavlje(null);
      setGrupa(null);
    } else {
      setGrupa(null);
    }
  }

  // "Mrvice" (breadcrumb): aktivni kontekst/filteri. Svaka mrvica ima:
  // - klik na labelu: suzi opseg na taj nivo (poništi niže - drill navigacija),
  // - "×": ukloni taj filter (i sve niže).
  const mrvice: {
    nivo: "vrsta" | "poglavlje" | "grupa";
    labela: string;
    onNavigate: () => void;
  }[] = [];
  if (vrsta !== null) {
    mrvice.push({
      nivo: "vrsta",
      labela: sentenceCase(vrsta),
      onNavigate: () => {
        setPoglavlje(null);
        setGrupa(null);
      },
    });
  }
  if (poglavlje !== null) {
    mrvice.push({
      nivo: "poglavlje",
      labela: sentenceCase(poglavlje),
      onNavigate: () => setGrupa(null),
    });
  }
  if (grupa !== null) {
    mrvice.push({ nivo: "grupa", labela: sentenceCase(grupa), onNavigate: () => {} });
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
            placeholder={
              opsegAktivan ? "Pretraži u ovoj grani (prečica: /)" : "Pretraži sve (prečica: /)"
            }
            className="pl-8"
            autoComplete="off"
          />
        </div>
      </div>

      {/* Breadcrumb (aktivni kontekst/filteri) - prikazuje se u OBA moda kad je
          izabrana grana; svaka mrvica se može ukloniti pojedinačno. */}
      {imaOpseg && (
        <div className="flex items-center gap-1.5 border-b px-2 py-2">
          {!pretragaAktivna && (
            <button
              type="button"
              onClick={nazad}
              className="flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Nazad na prethodni nivo"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Nazad
            </button>
          )}
          <nav aria-label="Aktivni filteri" className="min-w-0 flex-1">
            <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 text-xs text-muted-foreground">
              <li>
                <button
                  type="button"
                  onClick={resetSve}
                  className="rounded px-1 hover:text-foreground hover:underline"
                >
                  Sve
                </button>
              </li>
              {mrvice.map((m) => (
                <li key={m.nivo} className="flex min-w-0 items-center gap-1">
                  <ChevronRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="flex min-w-0 items-center rounded bg-muted pl-1.5">
                    <button
                      type="button"
                      onClick={m.onNavigate}
                      className="max-w-[8rem] truncate rounded py-0.5 font-medium text-foreground hover:underline"
                      title={m.labela}
                    >
                      {m.labela}
                    </button>
                    <button
                      type="button"
                      onClick={() => ukloniNivo(m.nivo)}
                      className="ml-0.5 shrink-0 rounded px-1 py-0.5 text-muted-foreground hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label={`Ukloni filter: ${m.labela}`}
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      )}

      {/* Opseg pretrage + opcija proširenja na cijeli šifarnik (samo u pretrazi). */}
      {pretragaAktivna && (
        <div className="flex items-center justify-between gap-2 border-b bg-muted/40 px-3 py-1.5 text-xs">
          <span className="flex min-w-0 items-center gap-1 text-muted-foreground">
            <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {opsegAktivan ? "Pretraga u ovoj grani" : "Pretraga: cijeli šifarnik"}
            </span>
          </span>
          {imaOpseg &&
            (opsegAktivan ? (
              <button
                type="button"
                onClick={() => setOpsegSvuda(true)}
                className="shrink-0 rounded px-1 font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Pretraži cijeli šifarnik
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setOpsegSvuda(false)}
                className="shrink-0 rounded px-1 font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Suzi na granu
              </button>
            ))}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-2">
        {/* ----------------- MOD: PRETRAGA ----------------- */}
        {pretragaAktivna && (
          <>
            {pretragaLoading && <ListaSkeleton />}
            {!pretragaLoading && (rezultati ?? []).length === 0 && (
              <p className="p-3 text-sm text-muted-foreground">
                {opsegAktivan
                  ? "Nema rezultata u ovoj grani. Probajte „Pretraži cijeli šifarnik”."
                  : "Nema rezultata za ovu pretragu."}
              </p>
            )}
            {!pretragaLoading && (rezultati ?? []).length > 0 && (
              <ul role="list">
                {(rezultati ?? []).map((n) => (
                  <PozicijaDugme
                    key={n.id}
                    n={n}
                    prikaziSifru
                    putanja={putanjaCvora(n)}
                    disabled={ucitavanje || readOnly}
                    onClick={() => onOdaberi(n.sifra)}
                  />
                ))}
              </ul>
            )}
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
