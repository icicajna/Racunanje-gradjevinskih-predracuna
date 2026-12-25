import { Injectable } from "@nestjs/common";
import type { DnevnikUnos, DnevnikZaglavlje, Predracun } from "@prisma/client";
import { formatirajDatum } from "../common/format.util";
import { generisiPdfIzHtml } from "../common/pdf.util";

/**
 * Pravi PDF građevinskog dnevnika u izgledu zvaničnog obrasca: naslovna stranica
 * (podaci o gradilištu, dozvola, nadzor, datumi) + jedna stranica po danu (dnevni
 * list). Kao i ostali izvozi: složimo samostalan HTML pa ga Chromium odštampa.
 */
@Injectable()
export class DnevnikPdfService {
  async generisiPdf(
    predracun: Predracun,
    zaglavlje: DnevnikZaglavlje | null,
    unosi: DnevnikUnos[],
  ): Promise<Buffer> {
    return generisiPdfIzHtml(renderDnevnikHtml(predracun, zaglavlje, unosi));
  }
}

// --- Pomoćne funkcije za siguran i uredan ispis ---

function escape(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Tekst (escapovan) ili crtica ako je prazno.
function t(value: string | null | undefined): string {
  const s = (value ?? "").toString().trim();
  return s ? escape(s) : "—";
}

// Datum ili crtica.
function d(value: Date | string | null | undefined): string {
  return value ? formatirajDatum(value as Date) : "—";
}

// Temperatura s jednom decimalom + °C, ili crtica. Prima Decimal/string/broj.
function temp(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = Number(value);
  if (Number.isNaN(n)) return "—";
  return `${n.toFixed(1)} °C`;
}

// Tekst s očuvanim prelomima redova (za višeredna polja opisa/napomena).
function viseredno(value: string | null | undefined): string {
  const s = (value ?? "").toString().trim();
  return s ? escape(s).replace(/\n/g, "<br/>") : "";
}

interface NadzorniRed {
  ime?: string;
  akt?: string;
}

/**
 * Čista funkcija: podaci -> HTML string (izdvojena da bude testabilna bez
 * Puppeteer-a). Dnevne stranice se štampaju hronološki (List 1 prvi), zato se
 * ulazna lista (koja dolazi najnovija-prvo) okreće.
 */
export function renderDnevnikHtml(
  predracun: Predracun,
  zaglavlje: DnevnikZaglavlje | null,
  unosi: DnevnikUnos[],
): string {
  const nazivGradjevine =
    (zaglavlje?.gradjevinaOpis && zaglavlje.gradjevinaOpis.trim()) || predracun.nazivObjekta;

  // Lista nadzornih inženjera iz JSON polja.
  const nadzorLista: NadzorniRed[] = Array.isArray(zaglavlje?.nadzorniInzenjeri)
    ? (zaglavlje!.nadzorniInzenjeri as unknown as NadzorniRed[])
    : [];
  const nadzorHtml =
    nadzorLista.length > 0
      ? nadzorLista
          .map(
            (n) => `
          <div class="nadzor-red">
            <div><span class="mini-label">Nadzorni inženjer:</span> ${t(n.ime)}</div>
            <div class="mini"><span class="mini-label">Akt o imenovanju:</span> ${t(n.akt)}</div>
          </div>`,
          )
          .join("")
      : `<div class="nadzor-red">—</div>`;

  // Naslovna (prva) stranica obrasca.
  const naslovnaHtml = `
  <section class="stranica">
    <div class="obrazac-oznaka">
      <span>Obrazac</span><span><em>Prva stranica građevinskog dnevnika</em></span>
    </div>

    <div class="okvir">
      <div class="okvir-naslov">Izvođač</div>
      <div class="okvir-sadrzaj">
        <div>${t(zaglavlje?.izvodjacNaziv)}</div>
        <div class="mini">${t(zaglavlje?.izvodjacAdresa)}</div>
        <div class="mini">OIB: ${t(zaglavlje?.izvodjacOIB)}</div>
      </div>
    </div>

    <div class="okvir">
      <div class="okvir-naslov">Investitor</div>
      <div class="okvir-sadrzaj">
        <div>${t(predracun.investitor)}</div>
        <div class="mini">${t(zaglavlje?.investitorAdresa)}</div>
      </div>
    </div>

    <h1 class="obrazac-naslov">GRAĐEVINSKI DNEVNIK</h1>
    <div class="podnaslov">${t(nazivGradjevine)}</div>
    <div class="podnaslov-mini">Građevina / dio građevine / radovi – mjesto građenja / adresa</div>

    <div class="okvir">
      <div class="okvir-naslov">Građevinska dozvola / rješenje o tipskom projektu</div>
      <div class="okvir-sadrzaj dozvola">
        <div><span class="mini-label">KLASA:</span> ${t(zaglavlje?.dozvolaKlasa)}</div>
        <div><span class="mini-label">URBROJ:</span> ${t(zaglavlje?.dozvolaUrbroj)}</div>
        <div><span class="mini-label">DATUM IZDAVANJA:</span> ${d(zaglavlje?.dozvolaDatum)}</div>
      </div>
    </div>

    <div class="okvir">
      <div class="okvir-naslov">Odgovorna osoba koja vodi građenje / izvođenje radova</div>
      <div class="okvir-sadrzaj">
        <div>${t(zaglavlje?.odgovornaOsobaIme)}</div>
        <div class="mini"><span class="mini-label">Akt o imenovanju:</span> ${t(zaglavlje?.odgovornaOsobaAkt)}</div>
      </div>
    </div>

    <div class="okvir">
      <div class="okvir-naslov">Stručni nadzor</div>
      <div class="okvir-sadrzaj">
        ${nadzorHtml}
        <div class="nadzor-red glavni">
          <div><span class="mini-label">Glavni nadzorni inženjer:</span> ${t(zaglavlje?.glavniNadzorniIme)}</div>
          <div class="mini"><span class="mini-label">Akt o imenovanju:</span> ${t(zaglavlje?.glavniNadzorniAkt)}</div>
        </div>
        <div class="mini nadzor-firma">
          ${t(zaglavlje?.nadzorFirmaNaziv)} · OIB: ${t(zaglavlje?.nadzorFirmaOIB)}
          <div class="mini-label">ime i adresa / naziv i sjedište osobe koja obavlja stručni nadzor, OIB</div>
        </div>
      </div>
    </div>

    <div class="okvir uski">
      <div class="okvir-naslov">Građenje / izvođenje radova</div>
      <div class="okvir-sadrzaj dozvola">
        <div><span class="mini-label">Prijava početka građenja:</span> ${d(zaglavlje?.prijavaPocetka)}</div>
        <div><span class="mini-label">Početak:</span> ${d(zaglavlje?.pocetakRadova)}</div>
        <div><span class="mini-label">Završetak:</span> ${d(zaglavlje?.zavrsetakRadova)}</div>
      </div>
    </div>
  </section>`;

  // Dnevne stranice - hronološki (List 1 prvi).
  const hronoloski = [...unosi].reverse();
  const stranice = hronoloski
    .map((u) => {
      const materijal = u.materijalIsporucen
        ? `<div class="mini materijal"><span class="mini-label">Isporučen materijal:</span> ${escape(u.materijalIsporucen)}</div>`
        : "";
      const napomena = u.napomena
        ? `<div class="mini napomena"><span class="mini-label">Napomena:</span> ${viseredno(u.napomena)}</div>`
        : "";
      return `
  <section class="stranica list">
    <div class="obrazac-oznaka">
      <span>Obrazac</span><span><em>Stranica građevinskog dnevnika</em></span>
    </div>

    <table class="list-zaglavlje">
      <tr>
        <td class="naslov-celija" rowspan="2"><strong>GRAĐEVINSKI DNEVNIK</strong></td>
        <td>Izvođač: ${t(zaglavlje?.izvodjacNaziv)}</td>
        <td class="list-broj">List br. <strong>${u.listBroj ?? "—"}</strong></td>
      </tr>
      <tr>
        <td>Građevina: ${t(nazivGradjevine)}</td>
        <td>Datum upisa: <strong>${d(u.datum)}</strong></td>
      </tr>
    </table>

    <table class="uvjeti">
      <tr>
        <th>Vremenski uvjeti</th>
        <th>Temperatura zraka</th>
        <th>Vodostaj</th>
        <th>Temperatura gradiva</th>
      </tr>
      <tr>
        <td>${t(u.vremenskiUslovi)}</td>
        <td class="center">${temp(u.temperaturaZraka)}</td>
        <td class="center">${t(u.vodostaj)}</td>
        <td class="center">${temp(u.temperaturaGradiva)}</td>
      </tr>
    </table>

    <table class="osoblje">
      <tr><th colspan="2">Stručna osposobljenost i tehnička opremljenost izvođača</th></tr>
      <tr>
        <td class="pola">
          <div class="mini-label">Zaposlenici${u.brojRadnika != null ? ` (ukupno ${u.brojRadnika})` : ""}</div>
          <div>${viseredno(u.radnaSnaga) || "—"}</div>
        </td>
        <td class="pola">
          <div class="mini-label">Strojevi</div>
          <div>${viseredno(u.mehanizacija) || "—"}</div>
        </td>
      </tr>
    </table>

    <div class="blok">
      <div class="blok-naslov">Upis i potpis osobe koja vodi građevinski dnevnik</div>
      <div class="blok-tekst">${viseredno(u.opisRadova) || "—"}</div>
      ${materijal}
      ${napomena}
    </div>

    <div class="blok">
      <div class="blok-naslov">Upis i potpis nadzornog inženjera i drugih osoba</div>
      <div class="blok-tekst">${viseredno(u.upisNadzora) || "—"}</div>
    </div>

    <table class="potpisi">
      <tr>
        <td>
          <div class="potpis-linija">${t(u.potpisVoditelj)}</div>
          <div class="mini-label">Odgovorna osoba koja vodi građenje / radove (datum i potpis)</div>
        </td>
        <td>
          <div class="potpis-linija">${t(u.potpisNadzor)}</div>
          <div class="mini-label">Nadzorni inženjer (datum i potpis)</div>
        </td>
      </tr>
    </table>
  </section>`;
    })
    .join("");

  const nemaUnosa = unosi.length === 0
    ? `<section class="stranica"><p class="prazno">Još nema dnevnih unosa u dnevniku.</p></section>`
    : "";

  return `<!doctype html>
<html lang="bs">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body { font-family: 'Inter', Arial, sans-serif; color: #1a1a1a; font-size: 12px; margin: 0; }
  .stranica { page-break-after: always; }
  .stranica:last-child { page-break-after: auto; }
  .obrazac-oznaka { display: flex; justify-content: space-between; font-size: 10px; color: #555; margin-bottom: 10px; }
  .obrazac-naslov { text-align: center; font-size: 18px; letter-spacing: 0.08em; margin: 18px 0 6px; }
  .podnaslov { text-align: center; font-style: italic; }
  .podnaslov-mini { text-align: center; font-size: 10px; color: #667085; margin-bottom: 14px; }
  .okvir { border: 1px solid #333; margin-bottom: 10px; }
  .okvir.uski { width: 60%; margin-left: auto; }
  .okvir-naslov { font-weight: 700; padding: 4px 8px; border-bottom: 1px solid #333; background: #f2f4f7; }
  .okvir-sadrzaj { padding: 8px; }
  .okvir-sadrzaj.dozvola { display: flex; flex-wrap: wrap; gap: 6px 24px; }
  .mini { font-size: 10px; color: #475467; }
  .mini-label { font-size: 10px; color: #667085; }
  .nadzor-red { padding: 4px 0; border-bottom: 1px dotted #ccc; }
  .nadzor-red.glavni { font-weight: 600; }
  .nadzor-firma { margin-top: 6px; }

  table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
  th, td { border: 1px solid #333; padding: 5px 7px; vertical-align: top; }
  th { background: #f2f4f7; text-align: left; font-size: 11px; }
  td.center, th.center { text-align: center; }
  td.pola { width: 50%; }
  .list-zaglavlje td { font-size: 11px; }
  .naslov-celija { width: 30%; text-align: center; font-size: 13px; letter-spacing: 0.04em; }
  .list-broj { width: 22%; }
  .uvjeti th, .uvjeti td { text-align: center; }
  .uvjeti td:first-child { text-align: left; }

  .blok { border: 1px solid #333; margin-bottom: 10px; }
  .blok-naslov { font-weight: 700; padding: 4px 8px; border-bottom: 1px solid #333; }
  .blok-tekst { padding: 8px; min-height: 60px; white-space: normal; }
  .materijal, .napomena { padding: 0 8px 6px; }

  .potpisi td { width: 50%; height: 48px; vertical-align: bottom; }
  .potpis-linija { border-top: 1px solid #333; padding-top: 3px; }
  .prazno { text-align: center; color: #667085; margin-top: 40px; }
</style>
</head>
<body>
  ${naslovnaHtml}
  ${stranice}
  ${nemaUnosa}
</body>
</html>`;
}
