import { Building2, ClipboardList, FilePlus2, HardHat, LogOut, UserCircle, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Lijeva fiksna navigacija (samo prijavljeni dio). Dugmad su "glupa" - ne
// sadrže logiku, nego pozovu funkcije (on...) koje im App proslijedi. "active"
// govori koja stavka je trenutno aktivna da se istakne bojom.

interface SidebarProps {
  active: "lista" | "zaposlenici" | "postavke" | "profil" | null; // koja je stranica aktivna
  onNoviPredracun: () => void;
  onProjekti: () => void;
  onZaposlenici: () => void;
  onPostavke: () => void;
  onProfil: () => void;
  onOdjava: () => void;
  ucitavanje?: boolean; // true dok se novi predračun kreira (onemogući dugme)
}

export function Sidebar({ active, onNoviPredracun, onProjekti, onZaposlenici, onPostavke, onProfil, onOdjava, ucitavanje }: SidebarProps) {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r bg-card">
      <div className="flex items-center gap-2 px-4 py-4">
        <HardHat className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
        <span className="truncate text-sm font-semibold tracking-tight">Predračun građevinskih radova</span>
      </div>

      <div className="px-3">
        <Button onClick={onNoviPredracun} disabled={ucitavanje} className="w-full justify-start">
          <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          Novi predračun
        </Button>
      </div>

      <nav className="mt-4 flex-1 space-y-1 px-3">
        <button
          type="button"
          onClick={onProjekti}
          className={cn(
            "flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
            active === "lista" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
          )}
        >
          <ClipboardList className="h-4 w-4" aria-hidden="true" />
          Projekti
        </button>
        <button
          type="button"
          onClick={onZaposlenici}
          className={cn(
            "flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
            active === "zaposlenici" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
          )}
        >
          <Users className="h-4 w-4" aria-hidden="true" />
          Zaposlenici
        </button>
      </nav>

      <div className="space-y-1 border-t px-3 py-3">
        <button
          type="button"
          onClick={onPostavke}
          className={cn(
            "flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
            active === "postavke" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
          )}
        >
          <Building2 className="h-4 w-4" aria-hidden="true" />
          Postavke firme
        </button>
        <button
          type="button"
          onClick={onProfil}
          className={cn(
            "flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
            active === "profil" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
          )}
        >
          <UserCircle className="h-4 w-4" aria-hidden="true" />
          Moj profil
        </button>
        <button
          type="button"
          onClick={onOdjava}
          className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Odjava
        </button>
      </div>
    </aside>
  );
}
