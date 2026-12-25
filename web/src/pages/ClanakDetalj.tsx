// ClanakDetalj — javna stranica jednog članka (ruta "/informacije/:id").
// Čita id iz URL-a, dohvata članak sa servera i prikazuje njegov naslov,
// kategoriju, datum i cijeli sadržaj (whitespace-pre-wrap čuva prelome redova).
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, HardHat } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDatum } from "@/lib/format";
import { api } from "@/api/client";

export function ClanakDetalj() {
  const { id } = useParams<{ id: string }>(); // id članka iz rute
  // Dohvati članak; enabled:!!id sprječava poziv dok id nije poznat.
  const { data: clanak, isLoading, isError } = useQuery({
    queryKey: ["clanak", id],
    queryFn: () => api.clanci.get(id as string),
    enabled: !!id,
  });

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b bg-card px-6 py-4">
        <Link to="/" className="flex items-center gap-2.5">
          <HardHat className="h-6 w-6 text-primary" aria-hidden="true" />
          <span className="text-lg font-semibold tracking-tight">Predračun građevinskih radova</span>
        </Link>
        <Link
          to="/informacije"
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Sve informacije
        </Link>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 space-y-4 px-6 py-10">
        {isLoading && (
          <div className="space-y-3">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-32 w-full" />
          </div>
        )}

        {isError && <p className="text-sm text-muted-foreground">Članak nije pronađen.</p>}

        {clanak && (
          <article className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">{clanak.kategorija}</p>
            <h1 className="text-2xl font-bold">{clanak.naslov}</h1>
            <p className="text-xs text-muted-foreground">{formatDatum(clanak.createdAt)}</p>
            <div className="whitespace-pre-wrap pt-2 text-sm leading-relaxed text-foreground">
              {clanak.sadrzaj}
            </div>
          </article>
        )}
      </main>
    </div>
  );
}
