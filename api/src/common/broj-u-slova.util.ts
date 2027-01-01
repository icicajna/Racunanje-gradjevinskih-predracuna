// Ispis iznosa riječima (bosanski) za račune: npr. 8766.16 ->
// "Osam hiljada sedamsto šezdeset šest KM i 16/100".
// Cijeli dio se ispisuje riječima, a feninzi kao dvocifreni razlomak NN/100
// (uobičajeno na fakturama, čitljivije od ispisivanja feninga riječima).

const JEDINICE = [
  "nula", "jedan", "dva", "tri", "četiri", "pet", "šest", "sedam", "osam", "devet",
  "deset", "jedanaest", "dvanaest", "trinaest", "četrnaest", "petnaest", "šesnaest",
  "sedamnaest", "osamnaest", "devetnaest",
];
const DESETICE = ["", "", "dvadeset", "trideset", "četrdeset", "pedeset", "šezdeset", "sedamdeset", "osamdeset", "devedeset"];
const STOTICE = ["", "sto", "dvjesto", "tristo", "četiristo", "petsto", "šeststo", "sedamsto", "osamsto", "devetsto"];

// Broj 0..999 u riječi. zenskiRod: za "hiljade" je 1 -> "jedna", 2 -> "dvije".
function do999(n: number, zenskiRod = false): string {
  const dijelovi: string[] = [];
  const s = Math.floor(n / 100);
  let ost = n % 100;
  if (s > 0) dijelovi.push(STOTICE[s]);

  const rijecZaCifru = (c: number): string => {
    if (zenskiRod && c === 1) return "jedna";
    if (zenskiRod && c === 2) return "dvije";
    return JEDINICE[c];
  };

  if (ost > 0) {
    if (ost < 20) {
      dijelovi.push(rijecZaCifru(ost));
    } else {
      const d = Math.floor(ost / 10);
      const j = ost % 10;
      dijelovi.push(DESETICE[d]);
      if (j > 0) dijelovi.push(rijecZaCifru(j));
    }
  }
  return dijelovi.join(" ");
}

// Pravilan oblik riječi "hiljada/hiljade" prema broju hiljada (bosanska gramatika).
function rijecHiljada(h: number): string {
  const zadnje2 = h % 100;
  const zadnja = h % 10;
  if (zadnje2 >= 11 && zadnje2 <= 14) return "hiljada";
  if (zadnja >= 2 && zadnja <= 4) return "hiljade";
  return "hiljada";
}

/** Cijeli broj (>= 0) u riječi, do miliona. */
export function celiBrojUSlova(n: number): string {
  if (n <= 0) return "nula";
  const dijelovi: string[] = [];

  const miliona = Math.floor(n / 1_000_000);
  const hiljada = Math.floor((n % 1_000_000) / 1000);
  const ostatak = n % 1000;

  if (miliona > 0) {
    dijelovi.push(do999(miliona));
    dijelovi.push(miliona === 1 ? "milion" : "miliona");
  }
  if (hiljada > 0) {
    dijelovi.push(do999(hiljada, true));
    dijelovi.push(rijecHiljada(hiljada));
  }
  if (ostatak > 0) {
    dijelovi.push(do999(ostatak));
  }
  return dijelovi.join(" ");
}

/**
 * Iznos u riječima za račun: "Osam hiljada sedamsto šezdeset šest KM i 16/100".
 * Prima string ("8766.16") ili broj. Negativne/nevalidne tretira kao 0.
 */
export function iznosUSlova(value: string | number): string {
  const broj = typeof value === "string" ? Number(value) : value;
  const siguran = Number.isFinite(broj) && broj > 0 ? broj : 0;
  const ukupnoFeninga = Math.round(siguran * 100);
  const cijeli = Math.floor(ukupnoFeninga / 100);
  const feninga = ukupnoFeninga % 100;

  const rijeci = celiBrojUSlova(cijeli);
  const glava = rijeci.charAt(0).toLocaleUpperCase("bs") + rijeci.slice(1);
  return `${glava} KM i ${String(feninga).padStart(2, "0")}/100`;
}
