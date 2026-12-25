// LoginPage — stranica za prijavu zaposlenika firme (email + lozinka).
// Nema javne registracije: naloge kreira administrator, a zaposlenik se ovdje
// samo prijavljuje. Uspješna prijava postavlja httpOnly JWT cookie (vidi useAuth)
// i preusmjerava korisnika u glavnu aplikaciju (/aplikacija).
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { HardHat, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLoginMutation, porukaGreske } from "@/hooks/useAuth";

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [lozinka, setLozinka] = useState("");
  const [greska, setGreska] = useState<string | null>(null); // poruka greške za prikaz korisniku
  const login = useLoginMutation();
  const navigate = useNavigate();

  // Slanje forme: poziva login mutaciju; kod uspjeha vodi u aplikaciju
  // (replace:true da se login ne vrati preko "nazad" dugmeta), kod greške
  // ispisuje čitljivu poruku (porukaGreske pretvara API grešku u tekst).
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setGreska(null);
    login.mutate(
      { email, lozinka },
      {
        onSuccess: () => navigate("/aplikacija", { replace: true }),
        onError: (err) => setGreska(porukaGreske(err)),
      },
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 px-6">
      <div className="w-full max-w-sm space-y-6 rounded-lg border bg-card p-8 shadow-sm">
        <div className="flex flex-col items-center gap-2 text-center">
          <HardHat className="h-7 w-7 text-primary" aria-hidden="true" />
          <h1 className="text-lg font-semibold">Prijava zaposlenika</h1>
          <p className="text-sm text-muted-foreground">Unesite email i lozinku za pristup aplikaciji firme.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lozinka">Lozinka</Label>
            <Input
              id="lozinka"
              type="password"
              autoComplete="current-password"
              required
              value={lozinka}
              onChange={(e) => setLozinka(e.target.value)}
            />
          </div>

          {greska && (
            <p role="alert" className="text-sm text-destructive">
              {greska}
            </p>
          )}

          <Button type="submit" className="w-full" disabled={login.isPending}>
            {login.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Prijava u toku…
              </>
            ) : (
              "Prijavi se"
            )}
          </Button>
        </form>

        <Link to="/" className="block text-center text-sm text-muted-foreground hover:text-primary hover:underline">
          Nazad na početnu
        </Link>
      </div>
    </div>
  );
}
