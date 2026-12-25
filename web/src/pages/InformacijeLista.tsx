// InformacijeLista — javna stranica "Korisne informacije" (ruta "/informacije").
// Prikazuje listu edukativnih članaka grupisanih po kategoriji; klik vodi na
// detalj članka (ClanakDetalj). Dio je javnog/marketinškog dijela aplikacije.
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, HardHat, Newspaper } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/api/client";

export function InformacijeLista() {
  // Učitaj sve objavljene članke sa servera.
  const { data: clanci, isLoading } = useQuery({
    queryKey: ["clanci"],
    queryFn: () => api.clanci.list(),
  });

  // Grupiši članke po kategoriji u Map (ključ = naziv kategorije) radi
  // prikaza u odvojenim sekcijama ispod.
  const poKategoriji = new Map<string, typeof clanci>();
  for (const c of clanci ?? []) {
    const lista = poKategoriji.get(c.kategorija) ?? [];
    lista.push(c);
    poKategoriji.set(c.kategorija, lista);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b bg-card px-6 py-4">
        <Link to="/" className="flex items-center gap-2.5">
          <HardHat className="h-6 w-6 text-primary" aria-hidden="true" />
          <span className="text-lg font-semibold tracking-tight">Predračun građevinskih radova</span>
        </Link>
        <Link to="/" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Početna
        </Link>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-6 py-10">
        <div className="flex items-center gap-2">
          <Newspaper className="h-5 w-5 text-primary" aria-hidden="true" />
          <h1 className="text-xl font-semibold">Korisne informacije</h1>
        </div>

        {isLoading && (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        )}

        {!isLoading && (clanci?.length ?? 0) === 0 && (
          <p className="text-sm text-muted-foreground">Sadržaj uskoro stiže.</p>
        )}

        {Array.from(poKategoriji.entries()).map(([kategorija, lista]) => (
          <section key={kategorija} className="space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {kategorija}
            </h2>
            <div className="space-y-2">
              {lista?.map((c) => (
                <Link
                  key={c.id}
                  to={`/informacije/${c.id}`}
                  className="block rounded-lg border bg-card p-4 transition-colors hover:bg-accent/40"
                >
                  <h3 className="font-medium">{c.naslov}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{c.sadrzaj}</p>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
