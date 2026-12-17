import { Injectable } from "@nestjs/common";
import puppeteer from "puppeteer";
import { formatirajBrojKM, formatirajDatum } from "../common/format.util";
import { Predracun, StavkaPredracuna } from "@prisma/client";

type StavkaSaNormativom = StavkaPredracuna & {
  normativ?: { naziv: string; poglavlje: string | null; grupe: string | null } | null;
};
type PredracunSaStavkama = Predracun & { stavke: StavkaSaNormativom[] };

@Injectable()
export class PdfExportService {
  async generisiPdf(predracun: PredracunSaStavkama): Promise<Buffer> {
    const html = this.renderHtml(predracun);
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

  private renderHtml(predracun: PredracunSaStavkama): string {
    const grupe = new Map<string, StavkaSaNormativom[]>();
    for (const s of predracun.stavke.sort((a, b) => a.rb - b.rb)) {
      const lista = grupe.get(s.grupaRadova) ?? [];
      lista.push(s);
      grupe.set(s.grupaRadova, lista);
    }

    let ukupnoBezPdv = 0;
    const grupeHtml = Array.from(grupe.entries())
      .map(([naziv, stavke]) => {
        const meduzbir = stavke.reduce((acc, s) => acc + Number(s.ukupno), 0);
        ukupnoBezPdv += meduzbir;
        const redovi = stavke
          .map((s) => {
            const glavno = this.sentence(s.normativ?.poglavlje ?? null) || s.opis;
            const detalj = [s.normativ?.grupe ?? null, s.normativ?.naziv ?? null]
              .map((x) => this.sentence(x))
              .filter(Boolean)
              .join(" › ");
            const opisHtml =
              `<div class="poz-glavno">${this.escape(glavno)}</div>` +
              (detalj ? `<div class="poz-detalj">${this.escape(detalj)}</div>` : "");
            return `
          <tr>
            <td class="center">${s.rb}</td>
            <td>${this.escape(s.sifra)}</td>
            <td>${opisHtml}</td>
            <td class="center">${this.escape(s.jedinica)}</td>
            <td class="right">${formatirajBrojKM(s.kolicina.toString(), false)}</td>
            <td class="right">${formatirajBrojKM(s.jedinicnaCijena.toString())}</td>
            <td class="right">${formatirajBrojKM(s.ukupno.toString())}</td>
          </tr>`;
          })
          .join("");
        return `
          <tr class="grupa-naslov"><td colspan="7">${this.escape(this.sentence(naziv))}</td></tr>
          ${redovi}
          <tr class="grupa-meduzbir">
            <td colspan="6">Međuzbir - ${this.escape(this.sentence(naziv))}</td>
            <td class="right">${formatirajBrojKM(meduzbir)}</td>
          </tr>`;
      })
      .join("");

    const pdv = ukupnoBezPdv * 0.17;
    const ukupnoSaPdv = ukupnoBezPdv + pdv;

    return `<!doctype html>
<html lang="bs">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body { font-family: 'Inter', Arial, sans-serif; color: #1a1a1a; font-size: 12px; margin: 0; }
  h1 { font-size: 18px; margin: 0 0 4px; }
  .poz-glavno { font-weight: 600; }
  .poz-detalj { font-size: 10px; color: #667085; margin-top: 2px; }
  .zaglavlje { display: flex; justify-content: space-between; margin-bottom: 14px; }
  .zaglavlje-polje { margin-bottom: 2px; }
  .zaglavlje-label { color: #555; font-size: 10px; text-transform: uppercase; letter-spacing: 0.03em; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; }
  th, td { border: 1px solid #d0d5dd; padding: 5px 7px; }
  th { background: #f2f4f7; text-align: left; font-size: 11px; }
  td.center, th.center { text-align: center; }
  td.right, th.right { text-align: right; }
  tr.grupa-naslov td { background: #e8ecf5; font-weight: 700; }
  tr.grupa-meduzbir td { font-weight: 700; background: #f8f9fb; }
  .totals { margin-top: 16px; width: 320px; margin-left: auto; }
  .totals div { display: flex; justify-content: space-between; padding: 3px 0; }
  .totals .sa-pdv { font-weight: 700; font-size: 14px; border-top: 2px solid #1a1a1a; margin-top: 4px; padding-top: 6px; }
  .footer-napomena { margin-top: 24px; font-size: 10px; color: #777; }
</style>
</head>
<body>
  <h1>PREDRAČUN GRAĐEVINSKIH RADOVA</h1>
  <div class="zaglavlje">
    <div>
      <div class="zaglavlje-polje"><span class="zaglavlje-label">Broj predračuna</span><br/>${this.escape(predracun.broj)}</div>
      <div class="zaglavlje-polje"><span class="zaglavlje-label">Naziv objekta</span><br/>${this.escape(predracun.nazivObjekta || "-")}</div>
    </div>
    <div>
      <div class="zaglavlje-polje"><span class="zaglavlje-label">Investitor</span><br/>${this.escape(predracun.investitor || "-")}</div>
      <div class="zaglavlje-polje"><span class="zaglavlje-label">Datum</span><br/>${formatirajDatum(predracun.datum)}</div>
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th class="center">Rb</th>
        <th>Šifra</th>
        <th>Opis pozicije</th>
        <th class="center">JM</th>
        <th class="right">Količina</th>
        <th class="right">Jed. cijena</th>
        <th class="right">Ukupno</th>
      </tr>
    </thead>
    <tbody>
      ${grupeHtml}
    </tbody>
  </table>
  <div class="totals">
    <div><span>Ukupno bez PDV-a</span><span>${formatirajBrojKM(ukupnoBezPdv)}</span></div>
    <div><span>PDV 17%</span><span>${formatirajBrojKM(pdv)}</span></div>
    <div class="sa-pdv"><span>UKUPNO SA PDV-om</span><span>${formatirajBrojKM(ukupnoSaPdv)}</span></div>
  </div>
  <div class="footer-napomena">Dokument generisan automatski - Predračun građevinskih radova.</div>
</body>
</html>`;
  }

  private escape(value: string): string {
    return value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  /**
   * Čisti fragment (vodeća crtica, završni zarez) i, ako je SVE VELIKIM
   * slovima, pretvara u "prvo veliko" (npr. ZEMLJANI RADOVI -> Zemljani radovi).
   * Nazive koji već imaju mala slova ostavlja netaknutim (čuva skraćenice).
   */
  private sentence(value: string | null | undefined): string {
    const t = (value ?? "")
      .trim()
      .replace(/^[-–•\s]+/, "")
      .replace(/[\s,;]+$/, "")
      .trim();
    if (!t) return "";
    if (/\p{Ll}/u.test(t)) return t;
    return t.charAt(0).toLocaleUpperCase("bs") + t.slice(1).toLocaleLowerCase("bs");
  }
}
