import { FileSpreadsheet, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatKM } from "@/lib/format";
import { api } from "@/api/client";
import type { TotalsDto } from "@/api/types";

interface TotalsFooterProps {
  predracunId: string;
  totals: TotalsDto;
  javni?: boolean;
}

// Fiksna traka na dnu ekrana: dugmad za izvoz (PDF/Excel) i ukupni iznosi
// (bez PDV-a, PDV, sa PDV-om). Bira firmine ili javne izvozne adrese prema "javni".
export function TotalsFooter({ predracunId, totals, javni = false }: TotalsFooterProps) {
  // Adrese za download su obične linkove (otvaraju se u novom tabu), pa kolačić
  // prijave ide uz zahtjev - zato izvoz ne ide kroz našu request() funkciju.
  const exportPdfUrl = javni ? api.javni.exportPdfUrl(predracunId) : api.exportPdfUrl(predracunId);
  const exportExcelUrl = javni ? api.javni.exportExcelUrl(predracunId) : api.exportExcelUrl(predracunId);

  return (
    <footer className="sticky bottom-0 z-30 border-t bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-6 py-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild>
            <a href={exportPdfUrl} target="_blank" rel="noopener noreferrer">
              <FileText className="h-4 w-4" aria-hidden="true" />
              Izvoz u PDF
            </a>
          </Button>
          <Button variant="outline" asChild>
            <a href={exportExcelUrl} target="_blank" rel="noopener noreferrer">
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              Izvoz u Excel
            </a>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-x-8 gap-y-1 text-right">
          <div>
            <div className="text-xs text-muted-foreground">Ukupno bez PDV-a</div>
            <div className="text-base font-medium tabular-nums">{formatKM(totals.ukupnoBezPdv)}</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">PDV 17%</div>
            <div className="text-base font-medium tabular-nums">{formatKM(totals.pdv)}</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">UKUPNO SA PDV-om</div>
            <div className="text-xl font-bold tabular-nums text-primary">{formatKM(totals.ukupnoSaPdv)}</div>
          </div>
        </div>
      </div>
    </footer>
  );
}
