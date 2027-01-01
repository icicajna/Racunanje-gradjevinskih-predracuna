import { Injectable } from "@nestjs/common";
import { PostavkeFirme } from "@prisma/client";
import { formatirajBrojKM, formatirajDatum } from "../common/format.util";
import { generisiPdfIzHtml } from "../common/pdf.util";
import { PostavkeFirmeService } from "../postavke-firme/postavke-firme.service";
import type { SituacijaZaPdf } from "./situacije.service";

const NAZIV_TIPA_VELIKO: Record<string, string> = {
  PRIVREMENA: "PRIVREMENA SITUACIJA",
  OKONCANA: "OKONČANA SITUACIJA",
};

/**
 * PDF izvoz situacije u zvaničnom izgledu građevinske (privremene/okončane)
 * situacije: zaglavlje izdavača (iz Postavki firme), blok naručitelja, zbirna
 * tabela (ugovoreno / ukupno izvedeno / po prethodnoj / po ovoj situaciji),
 * izjava, potpisi te obračun plaćanja i avansa.
 */
@Injectable()
export class SituacijaPdfExportService {
  constructor(private readonly postavkeService: PostavkeFirmeService) {}

  async generisiPdf(podaci: SituacijaZaPdf): Promise<Buffer> {
    const postavke = await this.postavkeService.get();
    return generisiPdfIzHtml(this.renderHtml(podaci, postavke));
  }

  private renderHtml(podaci: SituacijaZaPdf, f: PostavkeFirme | null): string {
    const { situacija: s, ugovorena, obavljenoKumulativno, prethodna, ovaSituacija, placanje, avans } = podaci;
    const p = s.predracun;
    const broj = (n: string) => formatirajBrojKM(n, false);
    const grad = (f?.postanskiGrad ?? "").replace(/^\s*\d+\s*/, "").trim();
    const period =
      s.periodOd && s.periodDo ? `${formatirajDatum(s.periodOd)} - ${formatirajDatum(s.periodDo)}` : "-";
    const naslov = `${s.broj}. ${NAZIV_TIPA_VELIKO[s.tip] ?? String(s.tip)}`;

    // Jedan red zbirne tabele.
    const red = (oznaka: string, iznos: { bezPdv: string; pdv: string; saPdv: string }, jak = false) => `
      <tr class="${jak ? "jak" : ""}">
        <td>${this.escape(oznaka)}</td>
        <td class="center">KM</td>
        <td class="right">${broj(iznos.bezPdv)}</td>
        <td class="right">${broj(iznos.pdv)}</td>
        <td class="right">${broj(iznos.saPdv)}</td>
      </tr>`;

    // Red u donjim blokovima (obračun plaćanja/avansa).
    const redObracun = (oznaka: string, vrijednost: string, okvir = false) => `
      <div class="obr-red ${okvir ? "obr-okvir" : ""}">
        <span>${this.escape(oznaka)}</span><span class="right">${broj(vrijednost)}</span>
      </div>`;

    return `<!doctype html>
<html lang="bs">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body { font-family: 'Inter', Arial, sans-serif; color: #111; font-size: 11px; margin: 0; }
  .right { text-align: right; }
  .center { text-align: center; }

  .vrh { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
  .naziv-firme { font-size: 20px; font-weight: 800; letter-spacing: -0.3px; }
  .djelatnost { font-weight: 700; font-size: 10px; margin-top: 1px; }
  .sitno { font-size: 9px; margin-top: 1px; line-height: 1.45; }

  .srednji { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-top: 20px; }
  .narucitelj-lbl { color: #555; margin-bottom: 4px; }
  .narucitelj-naziv { font-weight: 800; font-size: 13px; line-height: 1.5; }
  .info { border-collapse: collapse; min-width: 300px; }
  .info td { border: 1px solid #111; padding: 4px 8px; }
  .info td.k { font-weight: 700; }
  .info td.v { text-align: center; }
  .info tr.glava td { font-size: 15px; font-weight: 800; }

  .naslov { text-align: center; font-size: 18px; font-weight: 800; margin: 24px 0 12px; }
  .pod { margin: 2px 0; }
  .pod .lbl { display: inline-block; min-width: 90px; color: #333; }
  .pod .val { font-weight: 700; }

  table.zbir { width: 100%; border-collapse: collapse; margin-top: 12px; }
  table.zbir th, table.zbir td { border: 1px solid #111; padding: 5px 7px; }
  table.zbir thead th { background: #f2f4f7; text-align: center; font-size: 10px; }
  table.zbir td.right, table.zbir td.center { white-space: nowrap; }
  table.zbir td.right { text-align: right; }
  table.zbir td.center { text-align: center; width: 44px; }
  table.zbir tr.jak td { font-weight: 800; }

  .izjava { margin-top: 16px; font-size: 10px; }

  .potpisi { display: flex; justify-content: space-between; gap: 40px; margin-top: 36px; }
  .potpisi .kol { flex: 1; }
  .potpis { margin-top: 26px; }
  .potpis .crta { border-top: 1px solid #111; }
  .potpis .opis { text-align: center; font-size: 9px; margin-top: 2px; }

  .obracuni { display: flex; justify-content: space-between; gap: 40px; margin-top: 30px; }
  .obracuni .blok { flex: 1; }
  .obracuni h3 { font-size: 12px; font-weight: 800; margin: 0 0 6px; }
  .obr-red { display: flex; justify-content: space-between; padding: 3px 0; }
  .obr-red span.right { white-space: nowrap; }
  .obr-okvir { border: 1px solid #111; padding: 5px 7px; font-weight: 800; margin-top: 4px; }

  .footer { margin-top: 26px; font-size: 9px; color: #333; }
  .footer .kontakt { display: flex; justify-content: space-between; }
  .footer .podnozje { margin-top: 10px; text-align: center; white-space: pre-line; border-top: 1px solid #ccc; padding-top: 6px; }
</style>
</head>
<body>
  <!-- Zaglavlje: izdavač -->
  <div class="vrh">
    <div>
      <div class="naziv-firme">${this.escape(f?.naziv ?? "")}</div>
      ${f?.djelatnost ? `<div class="djelatnost">${this.escape(f.djelatnost)}</div>` : ""}
      ${f?.podnozje ? `<div class="sitno">${this.escape(this.prvaLinija(f.podnozje))}</div>` : ""}
      ${f?.adresa || f?.postanskiGrad ? `<div class="sitno">${this.escape([f?.postanskiGrad, f?.adresa].filter(Boolean).join(", "))}</div>` : ""}
      ${f?.idBroj || f?.pdvBroj ? `<div class="sitno">${[f?.idBroj ? "ID: " + this.escape(f.idBroj) : "", f?.pdvBroj ? "PDV: " + this.escape(f.pdvBroj) : ""].filter(Boolean).join("  •  ")}</div>` : ""}
      ${f?.ziroRacun ? `<div class="sitno">IBAN: ${this.escape(f.ziroRacun)}</div>` : ""}
      ${f?.telefon || f?.fax || f?.mobitel ? `<div class="sitno">${[f?.telefon ? "Tel: " + this.escape(f.telefon) : "", f?.fax ? "Fax: " + this.escape(f.fax) : "", f?.mobitel ? "Mob: " + this.escape(f.mobitel) : ""].filter(Boolean).join("  •  ")}</div>` : ""}
      ${f?.email ? `<div class="sitno">${this.escape(f.email)}</div>` : ""}
      ${f?.web ? `<div class="sitno">${this.escape(f.web)}</div>` : ""}
    </div>
  </div>

  <!-- Naručitelj + info box -->
  <div class="srednji">
    <div>
      <div class="narucitelj-lbl">Naručitelj:</div>
      <div class="narucitelj-naziv">
        ${this.escape(p.investitor || "-")}<br/>
        ${p.investitorId ? "ID " + this.escape(p.investitorId) + "<br/>" : ""}
        ${p.investitorAdresa ? this.escape(p.investitorAdresa) : ""}
      </div>
    </div>
    <table class="info">
      <tr class="glava"><td class="k">Situacija br.</td><td class="v">${this.escape(String(s.broj))}</td></tr>
      <tr><td class="k">Predračun (ugovor)</td><td class="v">${this.escape(p.broj)}</td></tr>
      <tr><td class="k">Mjesto izdavanja</td><td class="v">${this.escape(grad || "-")}</td></tr>
      <tr><td class="k">Datum izdavanja</td><td class="v">${formatirajDatum(s.datum)}</td></tr>
      <tr><td class="k">Period radova</td><td class="v">${this.escape(period)}</td></tr>
    </table>
  </div>

  <div class="naslov">${this.escape(naslov)}</div>

  <div class="pod"><span class="lbl">Objekt:</span> <span class="val">${this.escape(p.nazivObjekta || "-")}</span></div>
  <div class="pod"><span class="lbl">Predračun:</span> <span class="val">${this.escape(p.broj)}</span></div>

  <!-- Zbirna tabela -->
  <table class="zbir">
    <thead>
      <tr>
        <th></th>
        <th class="center">Jed.</th>
        <th class="right">Vrijednost bez PDV-a</th>
        <th class="right">PDV (17%)</th>
        <th class="right">Ukupno sa PDV-om</th>
      </tr>
    </thead>
    <tbody>
      ${red("Ugovorena vrijednost radova", ugovorena)}
      ${red("Ukupna vrijednost obavljenih radova", obavljenoKumulativno)}
      ${red("Vrijednost radova po prethodnoj situaciji", prethodna)}
      <tr class="jak"><td colspan="5">Neto vrijednost radova po ovoj situaciji</td></tr>
      ${red("Oporezivo po stopi 17%", ovaSituacija)}
      ${red("Neto vrijednost radova po ovoj situaciji ukupno", ovaSituacija, true)}
    </tbody>
  </table>

  <div class="izjava">
    Jamčimo pod moralnom, materijalnom i krivičnom odgovornošću za količine i kvalitetu obračunatih radova.
    Količine radova unesene su na temelju podataka iz građevinske knjige.
  </div>

  <!-- Potpisi -->
  <div class="potpisi">
    <div class="kol">
      <div class="potpis"><div class="crta"></div><div class="opis">Situaciju sastavio</div></div>
      <div class="potpis"><div class="crta"></div><div class="opis">Nadzorno tijelo</div></div>
      <div class="potpis"><div class="crta"></div><div class="opis">Naručitelj gradnje</div></div>
    </div>
    <div class="kol">
      <div class="potpis"><div class="crta"></div><div class="opis">Izvoditelj</div></div>
      <div class="potpis"><div class="crta"></div><div class="opis">Mjesto i datum</div></div>
    </div>
  </div>

  <!-- Obračun plaćanja / avansa -->
  <div class="obracuni">
    <div class="blok">
      <h3>OBRAČUN PLAĆANJA</h3>
      ${redObracun("Ukupna vrijednost KM", placanje.ukupnaVrijednost)}
      ${redObracun("Do sada plaćeno", placanje.doSadaPlaceno)}
      ${redObracun("Obračunato avansa ukupno", placanje.avansObracunatUkupno)}
      ${redObracun("Ostaje za platiti KM", placanje.ostajeZaPlatiti, true)}
    </div>
    <div class="blok">
      <h3>OBRAČUN AVANSA</h3>
      ${redObracun("Primljeno avansa KM", avans.primljeno)}
      ${redObracun("Obračunato u prethodnim situacijama", avans.uPrethodnim)}
      ${redObracun("Obračunato u ovoj situaciji", avans.uOvoj)}
      ${redObracun("Ukupno obračunato avansa", avans.ukupnoObracunato)}
      ${redObracun("Ostaje u avansu KM", avans.ostaje, true)}
    </div>
  </div>

  ${s.napomena ? `<div class="izjava"><strong>Napomena:</strong> ${this.escape(s.napomena)}</div>` : ""}

  <div class="footer">
    ${f?.sastavioZadano ? `<div class="kontakt"><span>Kontakt osoba: ${this.escape(f.sastavioZadano)}</span></div>` : ""}
    ${f?.podnozje ? `<div class="podnozje">${this.escape(f.podnozje)}</div>` : ""}
  </div>
</body>
</html>`;
  }

  // Prva linija višerednog teksta (za kratak podnaslov firme u zaglavlju).
  private prvaLinija(tekst: string): string {
    return tekst.split(/\r?\n/)[0] ?? "";
  }

  private escape(value: string): string {
    return value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }
}
