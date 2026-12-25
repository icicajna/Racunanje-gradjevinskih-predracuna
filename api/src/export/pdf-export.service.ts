import { Injectable } from "@nestjs/common";
import { formatirajBrojKM, formatirajDatum } from "../common/format.util";
import { ocistiPaSentenceCase } from "../common/text.util";
import { generisiPdfIzHtml } from "../common/pdf.util";
import { PredracunResponse } from "../predracuni/predracun-response";

/**
 * Pravi PDF predračuna. Pristup: složimo običan HTML dokument (renderPredracunHtml)
 * pa ga zajednički helper (generisiPdfIzHtml) odštampa u PDF preko Chromiuma.
 * Tako izgled kontrolišemo običnim CSS-om umjesto ručnog crtanja po PDF-u.
 *
 * VAŽNO (tačnost novca): servis NE računa nijedan iznos. Prima već izračunat
 * predračun (PredracunResponse) u kojem su međuzbiri i totali izračunati preko
 * ObracunService-a (Decimal). Ovdje se iznosi samo formatiraju za prikaz - nema
 * nijednog sabiranja/množenja novca floatom, pa su iznosi u PDF-u, Excelu, na
 * ekranu i u bazi uvijek identični.
 */
@Injectable()
export class PdfExportService {
  // Jedini javni ulaz: predračun -> gotov PDF (Buffer).
  async generisiPdf(predracun: PredracunResponse): Promise<Buffer> {
    return generisiPdfIzHtml(renderPredracunHtml(predracun));
  }
}

function escape(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * Čista funkcija: predračun (DTO) -> HTML string. Izdvojena iz klase da bude
 * testabilna bez Puppeteer-a (test provjerava da su prikazani iznosi tačno oni
 * koje je izračunao ObracunService). Troši `predracun.grupe` (sa gotovim
 * međuzbirima) i `predracun.totals` - bez ikakvog ponovnog računanja.
 */
export function renderPredracunHtml(predracun: PredracunResponse): string {
  const grupeHtml = predracun.grupe
    .map((grupa) => {
      const redovi = grupa.stavke
        .map((s) => {
          // Dvoredni opis: glavno = poglavlje (ili opis za ručne stavke),
          // detalj = grupa › operacija iz hijerarhije normativa.
          const glavno = ocistiPaSentenceCase(s.poglavlje) || s.opis;
          const detalj = [s.grupe, s.operacija]
            .map((x) => ocistiPaSentenceCase(x))
            .filter(Boolean)
            .join(" › ");
          const opisHtml =
            `<div class="poz-glavno">${escape(glavno)}</div>` +
            (detalj ? `<div class="poz-detalj">${escape(detalj)}</div>` : "");
          return `
          <tr>
            <td class="center">${s.rb}</td>
            <td>${escape(s.sifra)}</td>
            <td>${opisHtml}</td>
            <td class="center">${escape(s.jedinica)}</td>
            <td class="right">${formatirajBrojKM(s.kolicina, false)}</td>
            <td class="right">${formatirajBrojKM(s.jedinicnaCijena)}</td>
            <td class="right">${formatirajBrojKM(s.ukupno)}</td>
          </tr>`;
        })
        .join("");
      return `
          <tr class="grupa-naslov"><td colspan="7">${escape(ocistiPaSentenceCase(grupa.grupaRadova))}</td></tr>
          ${redovi}
          <tr class="grupa-meduzbir">
            <td colspan="6">Međuzbir - ${escape(ocistiPaSentenceCase(grupa.grupaRadova))}</td>
            <td class="right">${formatirajBrojKM(grupa.meduzbir)}</td>
          </tr>`;
    })
    .join("");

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
      <div class="zaglavlje-polje"><span class="zaglavlje-label">Broj predračuna</span><br/>${escape(predracun.broj)}</div>
      <div class="zaglavlje-polje"><span class="zaglavlje-label">Naziv objekta</span><br/>${escape(predracun.nazivObjekta || "-")}</div>
    </div>
    <div>
      <div class="zaglavlje-polje"><span class="zaglavlje-label">Investitor</span><br/>${escape(predracun.investitor || "-")}</div>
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
    <div><span>Ukupno bez PDV-a</span><span>${formatirajBrojKM(predracun.totals.ukupnoBezPdv)}</span></div>
    <div><span>PDV 17%</span><span>${formatirajBrojKM(predracun.totals.pdv)}</span></div>
    <div class="sa-pdv"><span>UKUPNO SA PDV-om</span><span>${formatirajBrojKM(predracun.totals.ukupnoSaPdv)}</span></div>
  </div>
  <div class="footer-napomena">Dokument generisan automatski - Predračun građevinskih radova.</div>
</body>
</html>`;
}
