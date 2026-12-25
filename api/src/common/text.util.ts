// Zajedničke tekstualne pomoćne funkcije za ispis naziva u dokumentima.
// Prije su postojale dvije skoro identične kopije (u PDF i Excel izvozu
// predračuna) - sad su na jednom mjestu da se ponašanje ne razilazi (DRY).

/**
 * Ako je tekst SAV velikim slovima (npr. "ZEMLJANI RADOVI"), pretvori ga u
 * "prvo veliko, ostalo malo" ("Zemljani radovi"). Tekst koji već sadrži bar
 * jedno malo slovo ostavlja netaknutim (čuva skraćenice i namjerna velika slova).
 * Prazan/undefined ulaz vraća prazan string. Koristi bosansku kolaciju.
 */
export function sentenceCase(value: string | null | undefined): string {
  const t = (value ?? "").trim();
  if (!t) return "";
  if (/\p{Ll}/u.test(t)) return t; // ima malo slovo -> ne diraj
  return t.charAt(0).toLocaleUpperCase("bs") + t.slice(1).toLocaleLowerCase("bs");
}

/**
 * Isto kao {@link sentenceCase}, ali prvo očisti fragment od vodeće crtice/nabrajanja
 * (`-`, `–`, `•`) i završnog zareza/tačke-zareza. Koristi PDF izvoz za dijelove
 * hijerarhije normativa (poglavlje/grupa) koji znaju doći sa takvim ukrasima.
 */
export function ocistiPaSentenceCase(value: string | null | undefined): string {
  const ocisceno = (value ?? "")
    .trim()
    .replace(/^[-–•\s]+/, "")
    .replace(/[\s,;]+$/, "")
    .trim();
  return sentenceCase(ocisceno);
}
