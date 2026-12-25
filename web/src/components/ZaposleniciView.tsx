import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, UserPlus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api, ApiError } from "@/api/client";

// Stranica "Zaposlenici": forma za dodavanje kolege (ime, email, lozinka) i
// tabela postojećih. Nema javne registracije - admin ovdje kreira naloge, a
// zaposleniku pošalje pristupne podatke (on lozinku kasnije mijenja u Profilu).

interface ZaposleniciViewProps {
  onNazad: () => void;
}

const PRAZNA_FORMA = { email: "", ime: "", lozinka: "" };

function porukaGreske(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  return "Došlo je do neočekivane greške. Pokušajte ponovo.";
}

export function ZaposleniciView({ onNazad }: ZaposleniciViewProps) {
  const qc = useQueryClient();
  const [forma, setForma] = useState(PRAZNA_FORMA);
  const { data: zaposlenici, isLoading } = useQuery({
    queryKey: ["zaposlenici"],
    queryFn: () => api.zaposlenici.list(),
  });

  const create = useMutation({
    mutationFn: () => api.zaposlenici.create(forma),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["zaposlenici"] });
      setForma(PRAZNA_FORMA);
      toast.success("Kolega je dodan - sada se može prijaviti.");
    },
    onError: (e) => toast.error(porukaGreske(e)),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onNazad}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Nazad na predračun
        </Button>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Users className="h-5 w-5 text-primary" aria-hidden="true" />
          Zaposlenici
        </h2>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate();
        }}
        className="grid grid-cols-1 gap-3 rounded-lg border bg-card p-5 sm:grid-cols-4"
      >
        <div className="space-y-1.5">
          <Label htmlFor="novi-ime">Ime i prezime</Label>
          <Input
            id="novi-ime"
            required
            value={forma.ime}
            onChange={(e) => setForma((f) => ({ ...f, ime: e.target.value }))}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="novi-email">Email</Label>
          <Input
            id="novi-email"
            type="email"
            required
            value={forma.email}
            onChange={(e) => setForma((f) => ({ ...f, email: e.target.value }))}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="novi-lozinka">Lozinka</Label>
          <Input
            id="novi-lozinka"
            type="password"
            required
            minLength={6}
            value={forma.lozinka}
            onChange={(e) => setForma((f) => ({ ...f, lozinka: e.target.value }))}
          />
        </div>
        <div className="flex items-end">
          <Button type="submit" className="w-full" disabled={create.isPending}>
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Dodaj kolegu
          </Button>
        </div>
      </form>

      {isLoading ? (
        <Skeleton className="h-32 w-full" />
      ) : (
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ime</TableHead>
                <TableHead>Email</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {zaposlenici?.map((z) => (
                <TableRow key={z.id}>
                  <TableCell>{z.ime}</TableCell>
                  <TableCell className="text-muted-foreground">{z.email}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
