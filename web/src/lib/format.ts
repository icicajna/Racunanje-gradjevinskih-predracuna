// Pomoćne funkcije za ispis brojeva i datuma na ekranu (frontend pandan
// api/common/format.util.ts na serveru). Ništa ne mijenjaju u podacima - samo
// pretvaraju vrijednosti u lijepe stringove za prikaz.

/**
 * Formatira broj u bosanski format "1.234,56 KM" (ili bez KM sufiksa).
 * Tačka = separator hiljada, zarez = decimalni. Ako vrijednost nije broj,
 * vraća "0,00" da se u interfejsu nikad ne pojavi "NaN".
 */
export function formatKM(value: string | number, saSufiksom = true): string {
  const n = Number(value);
  if (Number.isNaN(n)) return saSufiksom ? "0,00 KM" : "0,00";
  const fiksno = n.toFixed(2);
  const negativan = fiksno.startsWith("-");
  const [cio, decimalni] = (negativan ? fiksno.slice(1) : fiksno).split(".");
  // Regex ubacuje tačku na svaka 3 mjesta s desna (separator hiljada).
  const grupisano = cio.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const rezultat = `${negativan ? "-" : ""}${grupisano},${decimalni}`;
  return saSufiksom ? `${rezultat} KM` : rezultat;
}

/** Formatira broj bez KM oznake, npr. za količine. */
export function formatBroj(value: string | number): string {
  return formatKM(value, false);
}

/** Formatira datum u "dd.mm.yyyy". */
export function formatDatum(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const dan = String(d.getDate()).padStart(2, "0");
  const mjesec = String(d.getMonth() + 1).padStart(2, "0");
  const godina = d.getFullYear();
  return `${dan}.${mjesec}.${godina}`;
}

/** Konvertuje Date u "yyyy-mm-dd" za <input type="date">. */
export function datumZaInput(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const godina = d.getFullYear();
  const mjesec = String(d.getMonth() + 1).padStart(2, "0");
  const dan = String(d.getDate()).padStart(2, "0");
  return `${godina}-${mjesec}-${dan}`;
}

/**
 * Prikazuje naziv sa samo prvim velikim slovom. Ako string već sadrži mala
 * slova (npr. "Radnik KV", "Pripremni radovi") ostavlja ga netaknutim da se
 * sačuvaju skraćenice; konvertuje samo nazive pisane SVE VELIKIM slovima
 * (npr. "ZEMLJANI RADOVI" -> "Zemljani radovi"). Ne mijenja podatke u bazi.
 */
export function sentenceCase(s: string | null | undefined): string {
  if (!s) return "";
  const t = s.trim();
  if (/\p{Ll}/u.test(t)) return t;
  const malim = t.toLocaleLowerCase("bs");
  return malim.charAt(0).toLocaleUpperCase("bs") + malim.slice(1);
}

/**
 * Suprotno od formatKM: uzima ono što korisnik ukuca (npr. "1.234,56" ili
 * "1234.56") i pretvara u standardni oblik s tačkom ("1234.56") koji backend
 * očekuje. Izbaci tačke (hiljade) i zarez zamijeni tačkom (decimala).
 */
export function parsirajBroj(input: string): string {
  const ociscen = input.trim().replace(/\./g, "").replace(",", ".");
  return ociscen;
}
