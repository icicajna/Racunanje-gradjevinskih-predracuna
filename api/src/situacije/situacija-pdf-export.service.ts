import { Injectable } from "@nestjs/common";
import puppeteer from "puppeteer";
import { Predracun, StavkaPredracuna, StavkaSituacije, Situacija } from "@prisma/client";
import { formatirajBrojKM, formatirajDatum } from "../common/format.util";

type SituacijaZaIzvoz = Situacija & {
  predracun: Predracun;
  stavke: (StavkaSituacije & { stavkaPredracuna: StavkaPredracuna })[];
};

const NAZIV_TIPA: Record<string, string> = {
  PRIVREMENA: "Privremena situacija",
  OKONCANA: "Okončana situacija",
};

@Injectable()
export class SituacijaPdfExportService {
  async generisiPdf(situacija: SituacijaZaIzvoz): Promise<Buffer> {
    const html = this.renderHtml(situacija);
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

  private renderHtml(situacija: SituacijaZaIzvoz): string {
    const grupe = new Map<string, (StavkaSituacije & { stavkaPredracuna: StavkaPredracuna })[]>();
    for (const s of situacija.stavke) {
      const lista = grupe.get(s.stavkaPredracuna.grupaRadova) ?? [];
      lista.push(s);
      grupe.set(s.stavkaPredracuna.grupaRadova, lista);
    }

    const grupeHtml = Array.from(grupe.entries())
      .map(([naziv, stavke]) => {
        const redovi = stavke
          .map((s) => {
            const ugovoreno = Number(s.stavkaPredracuna.kolicina);
            const kumulativno = Number(s.kumulativnoIzvedeno);
            const procenat = ugovoreno > 0 ? ((kumulativno / ugovoreno) * 100).toFixed(1) : "-";
            return `
          <tr>
            <td>${this.escape(s.stavkaPredracuna.sifra)}</td>
            <td>${this.escape(s.stavkaPredracuna.opis)}</td>
            <td class="center">${this.escape(s.stavkaPredracuna.jedinica)}</td>
            <td class="right">${formatirajBrojKM(ugovoreno, false)}</td>
            <td class="right">${formatirajBrojKM(s.izvedenoOvajPut.toString(), false)}</td>
            <td class="right">${formatirajBrojKM(kumulativno, false)}</td>
            <td class="center">${procenat}%</td>
            <td class="right">${formatirajBrojKM(s.jedinicnaCijena.toString())}</td>
            <td class="right">${formatirajBrojKM(s.iznosOvajPut.toString())}</td>
          </tr>`;
          })
          .join("");
        return `<tr class="grupa-naslov"><td colspan="9">${this.escape(naziv)}</td></tr>${redovi}`;
      })
      .join("");

    const periodHtml =
      situacija.periodOd && situacija.periodDo
        ? `${formatirajDatum(situacija.periodOd)} - ${formatirajDatum(situacija.periodDo)}`
        : "-";

    return `<!doctype html>
<html lang="bs">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body { font-family: 'Inter', Arial, sans-serif; color: #1a1a1a; font-size: 11px; margin: 0; }
  h1 { font-size: 17px; margin: 0 0 4px; }
  .demo-napomena { background: #fff4e5; border: 1px solid #f0b429; color: #92400e; padding: 6px 10px; border-radius: 6px; font-size: 10px; margin-bottom: 14px; }
  .zaglavlje { display: flex; justify-content: space-between; margin-bottom: 14px; flex-wrap: wrap; gap: 8px; }
  .zaglavlje-polje { margin-bottom: 2px; }
  .zaglavlje-label { color: #555; font-size: 9px; text-transform: uppercase; letter-spacing: 0.03em; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; }
  th, td { border: 1px solid #d0d5dd; padding: 4px 6px; }
  th { background: #f2f4f7; text-align: left; font-size: 10px; }
  td.center, th.center { text-align: center; }
  td.right, th.right { text-align: right; }
  tr.grupa-naslov td { background: #e8ecf5; font-weight: 700; }
  .totals { margin-top: 16px; width: 340px; margin-left: auto; }
  .totals div { display: flex; justify-content: space-between; padding: 3px 0; }
  .totals .odbitak { color: #92400e; }
  .totals .sa-pdv { font-weight: 700; border-top: 1px solid #ccc; margin-top: 4px; padding-top: 6px; }
  .totals .za-isplatu { font-weight: 700; font-size: 15px; border-top: 2px solid #1a1a1a; margin-top: 4px; padding-top: 6px; }
  .footer-napomena { margin-top: 24px; font-size: 10px; color: #777; }
</style>
</head>
<body>
  <h1>${NAZIV_TIPA[situacija.tip] ?? situacija.tip} br. ${situacija.broj}</h1>
  <div class="demo-napomena">DEMO normativi - podaci zasnovani na probnim normativima koje treba provjeriti prije stvarne upotrebe.</div>
  <div class="zaglavlje">
    <div>
      <div class="zaglavlje-polje"><span class="zaglavlje-label">Predračun</span><br/>${this.escape(situacija.predracun.broj)}</div>
      <div class="zaglavlje-polje"><span class="zaglavlje-label">Naziv objekta</span><br/>${this.escape(situacija.predracun.nazivObjekta || "-")}</div>
    </div>
    <div>
      <div class="zaglavlje-polje"><span class="zaglavlje-label">Investitor</span><br/>${this.escape(situacija.predracun.investitor || "-")}</div>
      <div class="zaglavlje-polje"><span class="zaglavlje-label">Datum situacije</span><br/>${formatirajDatum(situacija.datum)}</div>
    </div>
    <div>
      <div class="zaglavlje-polje"><span class="zaglavlje-label">Period</span><br/>${periodHtml}</div>
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Šifra</th>
        <th>Opis pozicije</th>
        <th class="center">JM</th>
        <th class="right">Ugovoreno</th>
        <th class="right">Izvedeno ovaj put</th>
        <th class="right">Kumulativno</th>
        <th class="center">% izvršenja</th>
        <th class="right">Jed. cijena</th>
        <th class="right">Iznos ovaj put</th>
      </tr>
    </thead>
    <tbody>
      ${grupeHtml}
    </tbody>
  </table>
  <div class="totals">
    <div><span>Ukupno ovaj put bez PDV-a</span><span>${formatirajBrojKM(situacija.ukupnoBezPdv.toString())}</span></div>
    <div><span>PDV 17%</span><span>${formatirajBrojKM(situacija.pdv.toString())}</span></div>
    <div class="sa-pdv"><span>Ukupno ovaj put sa PDV-om</span><span>${formatirajBrojKM(situacija.ukupnoSaPdv.toString())}</span></div>
    <div class="odbitak"><span>Odbijen avans</span><span>-${formatirajBrojKM(Math.abs(Number(situacija.avansOdbijenOvajPut)))}</span></div>
    <div class="odbitak"><span>Zadržana garancija</span><span>-${formatirajBrojKM(Math.abs(Number(situacija.garancijaZadrzanaOvajPut)))}</span></div>
    <div class="za-isplatu"><span>ZA ISPLATU</span><span>${formatirajBrojKM(situacija.zaIsplatu.toString())}</span></div>
  </div>
  ${situacija.napomena ? `<p><strong>Napomena:</strong> ${this.escape(situacija.napomena)}</p>` : ""}
  <div class="footer-napomena">Dokument generisan automatski - ${NAZIV_TIPA[situacija.tip] ?? situacija.tip}.</div>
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
