import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuthQuery } from "@/hooks/useAuth";

// "Čuvar" rute: omota privatni dio aplikacije. Provjeri je li neko prijavljen;
// dok provjerava prikazuje spinner, ako nije - preusmjeri na /prijava, a ako
// jeste - prikaži sadržaj (children).
export function ZasticenaRuta({ children }: { children: ReactNode }) {
  const { data: zaposlenik, isLoading } = useAuthQuery();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-hidden="true" />
      </div>
    );
  }

  if (!zaposlenik) {
    return <Navigate to="/prijava" replace />;
  }

  return <>{children}</>;
}
