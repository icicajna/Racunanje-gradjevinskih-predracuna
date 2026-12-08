import { Injectable } from "@nestjs/common";
import puppeteer from "puppeteer";
import { Predracun, Racun, Situacija } from "@prisma/client";
import { formatirajBrojKM, formatirajDatum } from "../common/format.util";

type RacunZaIzvoz = Racun & { predracun: Predracun; situacija: Situacija };

const NAZIV_STATUSA: Record<string, string> = {
  NEPLACEN: "Neplaćen",
  DJELIMICNO_PLACEN: "Djelimično plaćen",
  PLACEN: "Plaćen",
};

@Injectable()
export class RacunPdfExportService {
  async generisiPdf(racun: RacunZaIzvoz): Promise<Buffer> {
    const html = this.renderHtml(racun);
    const browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
      executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
    });
    try {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: "networkidle0" });
      const pdfBuffer = await page.pdf({
        format: "A4",
        printBackground: true,
        margin: { top: "18mm", bottom: "16mm", left: "14mm", right: "14mm" },
      });
      return Buffer.from(pdfBuffer);
    } finally {
      await browser.close();
    }
  }

  private renderHtml(racun: RacunZaIzvoz): string {
    return `<!doctype html>
<html lang="bs">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body { font-family: 'Inter', Arial, sans-serif; color: #1a1a1a; font-size: 12px; margin: 0; }
  h1 { font-size: 18px; margin: 0 0 4px; }
  .zaglavlje { display: flex; justify-content: space-between; margin-bottom: 18px; flex-wrap: wrap; gap: 8px; }
  .zaglavlje-polje { margin-bottom: 6px; }
  .zaglavlje-label { color: #555; font-size: 10px; text-transform: uppercase; letter-spacing: 0.03em; }
  .iznos-box { margin-top: 20px; padding: 16px; border: 2px solid #1a1a1a; border-radius: 8px; width: 320px; }
  .iznos-box .za-platiti { font-weight: 700; font-size: 20px; }
  .status { display: inline-block; margin-top: 16px; padding: 4px 10px; border-radius: 6px; background: #f2f4f7; font-weight: 700; }
  .footer-napomena { margin-top: 28px; font-size: 10px; color: #777; }
</style>
</head>
<body>
  <h1>RAČUN br. ${this.escape(racun.broj)}</h1>
  <div class="zaglavlje">
    <div>
      <div class="zaglavlje-polje"><span class="zaglavlje-label">Predračun</span><br/>${this.escape(racun.predracun.broj)}</div>
      <div class="zaglavlje-polje"><span class="zaglavlje-label">Naziv objekta</span><br/>${this.escape(racun.predracun.nazivObjekta || "-")}</div>
      <div class="zaglavlje-polje"><span class="zaglavlje-label">Investitor</span><br/>${this.escape(racun.predracun.investitor || "-")}</div>
    </div>
    <div>
      <div class="zaglavlje-polje"><span class="zaglavlje-label">Osnov (situacija)</span><br/>Situacija br. ${racun.situacija.broj}</div>
      <div class="zaglavlje-polje"><span class="zaglavlje-label">Datum računa</span><br/>${formatirajDatum(racun.datum)}</div>
      <div class="zaglavlje-polje"><span class="zaglavlje-label">Rok plaćanja</span><br/>${racun.rokPlacanja ? formatirajDatum(racun.rokPlacanja) : "-"}</div>
    </div>
  </div>
  <div class="iznos-box">
    <div class="za-platiti">${formatirajBrojKM(racun.iznos.toString())}</div>
    <div class="status">${NAZIV_STATUSA[racun.status] ?? racun.status}</div>
  </div>
  ${racun.napomena ? `<p><strong>Napomena:</strong> ${this.escape(racun.napomena)}</p>` : ""}
  <div class="footer-napomena">Dokument generisan automatski - Račun na osnovu situacije br. ${racun.situacija.broj}.</div>
</body>
</html>`;
  }

  private escape(value: string): string {
    return value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }
}
