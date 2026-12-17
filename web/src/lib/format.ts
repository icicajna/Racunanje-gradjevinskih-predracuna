/** Formatira broj u bosanski format "1.234,56 KM" (ili bez KM sufiksa). */
export function formatKM(value: string | number, saSufiksom = true): string {
  const n = Number(value);
  if (Number.isNaN(n)) return saSufiksom ? "0,00 KM" : "0,00";
  const fiksno = n.toFixed(2);
  const negativan = fiksno.startsWith("-");
  const [cio, decimalni] = (negativan ? fiksno.slice(1) : fiksno).split(".");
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

/** Parsira bosanski unos broja ("1.234,56" ili "1234.56") u standardni decimalni string. */
export function parsirajBroj(input: string): string {
  const ociscen = input.trim().replace(/\./g, "").replace(",", ".");
  return ociscen;
}
