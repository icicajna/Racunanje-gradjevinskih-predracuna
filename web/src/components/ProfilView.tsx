import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, KeyRound, LogOut, UserCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthQuery, useChangePasswordMutation, porukaGreske } from "@/hooks/useAuth";

// Stranica "Moj profil": prikaz podataka naloga, forma za promjenu lozinke i
// dugme za odjavu. Zaposlenik ovdje mijenja lozinku koju mu je firma dodijelila.

interface ProfilViewProps {
  onNazad: () => void; // povratak na predračun
  onOdjava: () => void; // odjava
}

const PRAZNA_FORMA = { stara: "", nova: "", potvrda: "" };

export function ProfilView({ onNazad, onOdjava }: ProfilViewProps) {
  const { data: zaposlenik, isLoading } = useAuthQuery(); // trenutni korisnik
  const [forma, setForma] = useState(PRAZNA_FORMA); // polja forme za lozinku
  const promjena = useChangePasswordMutation();

  // Slanje forme: prvo provjeri lozinku ovdje (dužina + podudaranje potvrde),
  // pa pozovi server. Na uspjeh isprazni formu i javi poruku.
  function posalji(e: React.FormEvent) {
    e.preventDefault(); // spriječi klasično slanje forme (reload stranice)
    if (forma.nova.length < 6) {
      toast.error("Nova lozinka mora imati najmanje 6 karaktera.");
      return;
    }
    if (forma.nova !== forma.potvrda) {
      toast.error("Nova lozinka i potvrda se ne podudaraju.");
      return;
    }
    promjena.mutate(
      { staraLozinka: forma.stara, novaLozinka: forma.nova },
      {
        onSuccess: () => {
          setForma(PRAZNA_FORMA);
          toast.success("Lozinka je uspješno promijenjena.");
        },
        onError: (err) => toast.error(porukaGreske(err)),
      },
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onNazad}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Nazad na predračun
        </Button>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <UserCircle className="h-5 w-5 text-primary" aria-hidden="true" />
          Moj profil
        </h2>
      </div>

      {/* Podaci o nalogu */}
      <section className="rounded-lg border bg-card p-5" aria-label="Podaci o nalogu">
        <h3 className="mb-3 text-sm font-semibold text-muted-foreground">Podaci o nalogu</h3>
        {isLoading ? (
          <Skeleton className="h-16 w-full" />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs text-muted-foreground">Ime i prezime</p>
              <p className="font-medium">{zaposlenik?.ime ?? "-"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Email (za prijavu)</p>
              <p className="font-medium">{zaposlenik?.email ?? "-"}</p>
            </div>
          </div>
        )}
      </section>

      {/* Promjena lozinke */}
      <section className="rounded-lg border bg-card p-5" aria-label="Promjena lozinke">
        <h3 className="mb-1 flex items-center gap-2 text-sm font-semibold">
          <KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />
          Promjena lozinke
        </h3>
        <p className="mb-4 text-sm text-muted-foreground">
          Promijenite lozinku koju vam je firma dodijelila. Nova lozinka mora imati najmanje 6 karaktera.
        </p>
        <form onSubmit={posalji} className="max-w-md space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="stara-lozinka">Trenutna lozinka</Label>
            <Input
              id="stara-lozinka"
              type="password"
              autoComplete="current-password"
              required
              value={forma.stara}
              onChange={(e) => setForma((f) => ({ ...f, stara: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="nova-lozinka">Nova lozinka</Label>
            <Input
              id="nova-lozinka"
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              value={forma.nova}
              onChange={(e) => setForma((f) => ({ ...f, nova: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="potvrda-lozinka">Potvrdi novu lozinku</Label>
            <Input
              id="potvrda-lozinka"
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              value={forma.potvrda}
              onChange={(e) => setForma((f) => ({ ...f, potvrda: e.target.value }))}
            />
          </div>
          <Button type="submit" disabled={promjena.isPending}>
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            Sačuvaj novu lozinku
          </Button>
        </form>
      </section>

      {/* Odjava */}
      <section className="rounded-lg border bg-card p-5" aria-label="Odjava">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold">Odjava</h3>
            <p className="text-sm text-muted-foreground">Odjavite se sa svog naloga na ovom uređaju.</p>
          </div>
          <Button variant="outline" onClick={onOdjava}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Odjavi se
          </Button>
        </div>
      </section>
    </div>
  );
}
