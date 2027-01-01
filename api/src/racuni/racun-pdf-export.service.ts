import { Injectable } from "@nestjs/common";
import { Predracun, PostavkeFirme, Racun, Situacija, StavkaPredracuna, StavkaSituacije } from "@prisma/client";
import { formatirajBrojKM, formatirajDatum } from "../common/format.util";
import { iznosUSlova } from "../common/broj-u-slova.util";
import { generisiPdfIzHtml } from "../common/pdf.util";
import { PostavkeFirmeService } from "../postavke-firme/postavke-firme.service";

type RacunZaIzvoz = Racun & {
  predracun: Predracun;
  situacija: Situacija & { stavke: (StavkaSituacije & { stavkaPredracuna: StavkaPredracuna })[] };
};

/**
 * PDF izvoz računa (fakture) u zvaničnom izgledu građevinskog računa (R-1):
 * zaglavlje s podacima izdavača (iz Postavki firme) i uokvireni blok kupca
 * (investitor s predračuna), tabela stavki (opis + iznos), zbirovi (ukupno,
 * PDV, sveukupno za platiti), iznos slovima, potpis i podnožje firme.
 */
@Injectable()
export class RacunPdfExportService {
  constructor(private readonly postavkeService: PostavkeFirmeService) {}

  async generisiPdf(racun: RacunZaIzvoz): Promise<Buffer> {
    const postavke = await this.postavkeService.get();
    return generisiPdfIzHtml(this.renderHtml(racun, postavke));
  }

  // Slaže HTML računa u zvaničnom izgledu.
  private renderHtml(racun: RacunZaIzvoz, postavke: PostavkeFirme | null): string {
    const p = racun.predracun;
    const s = racun.situacija;
    const f = postavke;

    const broj = (n: string) => formatirajBrojKM(n, false); // bez "KM" sufiksa (kolona je u KM)

    const imaAvans = Number(s.avansOdbijenOvajPut) > 0;
    const imaGarancija = Number(s.garancijaZadrzanaOvajPut) > 0;
    const imaOdbitaka = imaAvans || imaGarancija;

    // Grad (bez poštanskog broja) za liniju "Mjesto, datum".
    const grad = (f?.postanskiGrad ?? "").replace(/^\s*\d+\s*/, "").trim();

    // Uvodni tekst iznad tabele (objekt + situacija + period).
    let uvod = "Za izvedene radove";
    if (p.nazivObjekta) uvod += ` na objektu "${p.nazivObjekta}"`;
    uvod += `, po situaciji br. ${s.broj}`;
    if (s.periodOd && s.periodDo) {
      uvod += ` za period ${formatirajDatum(s.periodOd)} - ${formatirajDatum(s.periodDo)}`;
    }
    uvod += ".";

    // Red po stavci iz situacije (pozicije predračuna vezane za ovu situaciju):
    // šifra+opis, jedinica, izvedena količina ovaj put, jedinična cijena, iznos.
    const stavkeHtml = s.stavke
      .map((st, i) => {
        const sp = st.stavkaPredracuna;
        const opisStavke = [sp.sifra, sp.opis].filter(Boolean).join(" - ");
        return `
      <tr>
        <td class="rb">${i + 1}</td>
        <td>${this.escape(opisStavke)}</td>
        <td class="jm">${this.escape(sp.jedinica)}</td>
        <td class="num">${broj(st.izvedenoOvajPut.toString())}</td>
        <td class="num">${broj(st.jedinicnaCijena.toString())}</td>
        <td class="iznos">${broj(st.iznosOvajPut.toString())}</td>
      </tr>`;
      })
      .join("");

    // Redovi zbirova (tfoot). Ako ima avansa/garancije, prikaži i među-zbir sa PDV-om
    // pa odbitke, pa konačni iznos; inače jednostavno ukupno/PDV/sveukupno.
    const redoviZbira: string[] = [
      this.redZbira("UKUPNO", broj(s.ukupnoBezPdv.toString())),
      this.redZbira("PDV (17%)", broj(s.pdv.toString())),
    ];
    if (imaOdbitaka) {
      redoviZbira.push(this.redZbira("Ukupno sa PDV-om", broj(s.ukupnoSaPdv.toString())));
      if (imaAvans) redoviZbira.push(this.redZbira("Odbijeni avans", "-" + broj(s.avansOdbijenOvajPut.toString())));
      if (imaGarancija)
        redoviZbira.push(this.redZbira("Zadržana garancija", "-" + broj(s.garancijaZadrzanaOvajPut.toString())));
    }
    const sveukupno = this.redZbira("SVEUKUPNO ZA PLATITI", broj(racun.iznos.toString()), true);

    return `<!doctype html>
<html lang="bs">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body { font-family: 'Inter', Arial, sans-serif; color: #111; font-size: 11px; margin: 0; }
  .vrh { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
  .naziv-firme { font-size: 26px; font-weight: 800; letter-spacing: -0.5px; }
  .djelatnost { font-weight: 700; margin-top: 2px; }
  .sitno { font-size: 10px; margin-top: 2px; }
  .kontakt { text-align: right; font-size: 10px; line-height: 1.5; }
  .kontakt .jak { font-weight: 700; }
  .srednji { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-top: 22px; }
  .datumi .lbl { font-weight: 700; display: inline-block; min-width: 130px; }
  .kupac { border: 1px solid #111; padding: 8px 14px; min-width: 240px; text-align: center; }
  .kupac-naziv { font-weight: 700; }
  .naslov { text-align: center; font-style: italic; font-size: 18px; font-weight: 800; margin: 26px 0 14px; }
  table.stavke { width: 100%; border-collapse: collapse; }
  table.stavke th, table.stavke td { border: 1px solid #111; padding: 5px 7px; vertical-align: top; }
  table.stavke thead th { text-align: center; font-weight: 700; }
  th.rb, td.rb { width: 46px; text-align: center; }
  th.jm, td.jm { width: 44px; text-align: center; }
  th.num, td.num { width: 92px; text-align: right; white-space: nowrap; }
  th.iznos, td.iznos { width: 120px; text-align: right; white-space: nowrap; }
  .uvod { margin: 4px 0 2px; }
  tfoot td { font-weight: 700; }
  tfoot td.oznaka { text-align: left; border-right: none; }
  tfoot td.vrijednost { text-align: right; white-space: nowrap; }
  tfoot tr.glavni td { font-size: 14px; }
  .slovima { margin-top: 10px; font-weight: 700; }
  .napomena { margin-top: 6px; }
  .potpisi { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 48px; }
  .potpis-linija { text-align: center; }
  .potpis-crta { border-top: 1px solid #111; width: 220px; margin-bottom: 3px; }
  .podnozje { margin-top: 40px; text-align: center; font-size: 9px; color: #333; white-space: pre-line; border-top: 1px solid #ccc; padding-top: 6px; }
</style>
</head>
<body>
  <div class="vrh">
    <div class="izdavac">
      <div class="naziv-firme">${this.escape(f?.naziv ?? "")}</div>
      ${f?.djelatnost ? `<div class="djelatnost">${this.escape(f.djelatnost)}</div>` : ""}
      ${f?.ziroRacun ? `<div class="sitno">Žiro račun: ${this.escape(f.ziroRacun)}</div>` : ""}
      ${f?.email ? `<div class="sitno">e-mail: ${this.escape(f.email)}</div>` : ""}
      ${f?.web ? `<div class="sitno">${this.escape(f.web)}</div>` : ""}
    </div>
    <div class="kontakt">
      ${f?.postanskiGrad ? `<div class="jak">${this.escape(f.postanskiGrad)}</div>` : ""}
      ${f?.adresa ? `<div>${this.escape(f.adresa)}</div>` : ""}
      ${f?.telefon ? `<div>Tel: ${this.escape(f.telefon)}</div>` : ""}
      ${f?.fax ? `<div>Fax: ${this.escape(f.fax)}</div>` : ""}
      ${f?.mobitel ? `<div>Mob: ${this.escape(f.mobitel)}</div>` : ""}
      ${f?.idBroj ? `<div class="jak">ID: ${this.escape(f.idBroj)}</div>` : ""}
      ${f?.pdvBroj ? `<div class="jak">PDV: ${this.escape(f.pdvBroj)}</div>` : ""}
    </div>
  </div>

  <div class="srednji">
    <div class="datumi">
      <div><span class="lbl">Mjesto, datum:</span> ${this.escape(grad)}${grad ? " " : ""}${formatirajDatum(racun.datum)}</div>
      <div><span class="lbl">Valuta (rok plaćanja):</span> ${racun.rokPlacanja ? formatirajDatum(racun.rokPlacanja) : "-"}</div>
    </div>
    <div class="kupac">
      <div class="kupac-naziv">${this.escape(p.investitor || "-")}</div>
      ${p.investitorAdresa ? `<div>${this.escape(p.investitorAdresa)}</div>` : ""}
      ${p.investitorId ? `<div>ID: ${this.escape(p.investitorId)}</div>` : ""}
    </div>
  </div>

  <h1 class="naslov">Račun R-1 : ${this.escape(racun.broj)}</h1>

  <div class="uvod">${this.escape(uvod)}</div>

  <table class="stavke">
    <thead>
      <tr>
        <th class="rb">Red. br.</th>
        <th>Opis</th>
        <th class="jm">JM</th>
        <th class="num">Količina</th>
        <th class="num">Jed. cijena (KM)</th>
        <th class="iznos">Iznos (KM)</th>
      </tr>
    </thead>
    <tbody>
      ${stavkeHtml}
    </tbody>
    <tfoot>
      ${redoviZbira.join("")}
      ${sveukupno}
    </tfoot>
  </table>

  <div class="slovima">Slovima: ${this.escape(iznosUSlova(racun.iznos.toString()))}</div>
  ${racun.napomena ? `<div class="napomena"><strong>Napomena:</strong> ${this.escape(racun.napomena)}</div>` : ""}

  <div class="potpisi">
    <div class="sastavio">Sastavio: ${this.escape(f?.sastavioZadano ?? "")}</div>
    <div class="potpis-linija">
      <div class="potpis-crta"></div>
      potpis odgovorne osobe
    </div>
  </div>

  ${f?.podnozje ? `<div class="podnozje">${this.escape(f.podnozje)}</div>` : ""}
</body>
</html>`;
  }

  // Jedan red zbira u tfoot-u (oznaka lijevo, vrijednost desno). "glavni" = krupniji.
  private redZbira(oznaka: string, vrijednost: string, glavni = false): string {
    return `<tr class="${glavni ? "glavni" : ""}"><td class="oznaka" colspan="5">${this.escape(oznaka)}</td><td class="vrijednost">${vrijednost}</td></tr>`;
  }

  private escape(value: string): string {
    return value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }
}
