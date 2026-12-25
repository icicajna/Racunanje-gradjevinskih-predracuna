// Kartice (tabovi) za prebacivanje između dijelova jednog projekta: predračun,
// situacije, računi, dnevnik. Samo prikaz - koji je aktivan i promjenu drži App.
import { BookText, FileSpreadsheet, FileText, Receipt } from "lucide-react";
import { cn } from "@/lib/utils";

type ProjekatPrikaz = "predracun" | "situacije" | "racuni" | "dnevnik";

interface ProjekatTabsProps {
  active: ProjekatPrikaz;
  onChange: (prikaz: ProjekatPrikaz) => void;
}

const TABOVI: { key: ProjekatPrikaz; label: string; icon: typeof FileText }[] = [
  { key: "predracun", label: "Predračun", icon: FileText },
  { key: "situacije", label: "Situacije", icon: FileSpreadsheet },
  { key: "racuni", label: "Računi", icon: Receipt },
  { key: "dnevnik", label: "Dnevnik radova", icon: BookText },
];

export function ProjekatTabs({ active, onChange }: ProjekatTabsProps) {
  return (
    <div className="flex gap-1 border-b" role="tablist" aria-label="Dijelovi projekta">
      {TABOVI.map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          aria-selected={active === tab.key}
          onClick={() => onChange(tab.key)}
          className={cn(
            "flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium transition-colors",
            active === tab.key
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          <tab.icon className="h-4 w-4" aria-hidden="true" />
          {tab.label}
        </button>
      ))}
    </div>
  );
}
