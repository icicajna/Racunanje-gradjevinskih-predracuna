// Pomoćne funkcije za ispis brojeva i datuma u našem (bosanskom) formatu.
// Koriste ih PDF i Excel izvoz da iznosi i datumi izgledaju ispravno u dokumentima.

/**
 * Formatira broj u bosanski format "1.234,56 KM" (ili bez "KM" sufiksa).
 * U nas je tačka separator hiljada, a zarez decimalni - obrnuto od engleskog.
 */
export function formatirajBrojKM(value: string | number, saSufiksom = true): string {
  const n = Number(value);
  const fiksno = n.toFixed(2); // uvijek 2 decimale, npr. "1234.5" -> "1234.50"
  const negativan = fiksno.startsWith("-");
  // Razdvoji cijeli i decimalni dio (privremeno bez znaka minus).
  const [cio, decimalni] = (negativan ? fiksno.slice(1) : fiksno).split(".");
  // Ubaci tačku kao separator hiljada: regex pronalazi mjesta gdje treba tačka
  // (svaka 3 cifre s desna) i tu je umetne. "1234567" -> "1.234.567".
  const grupisano = cio.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  // Spoji nazad: (minus ako treba) + grupisane hiljade + zarez + decimale.
  const rezultat = `${negativan ? "-" : ""}${grupisano},${decimalni}`;
  return saSufiksom ? `${rezultat} KM` : rezultat;
}

/** Formatira datum u "dd.mm.yyyy" (npr. 05.03.2026), kako se piše kod nas. */
export function formatirajDatum(date: Date | string): string {
  // Prihvati i Date objekat i string iz baze/JSON-a, pa normalizuj u Date.
  const d = typeof date === "string" ? new Date(date) : date;
  const dan = String(d.getDate()).padStart(2, "0"); // uvijek 2 cifre: "5" -> "05"
  const mjesec = String(d.getMonth() + 1).padStart(2, "0"); // getMonth je 0-baziran, +1
  const godina = d.getFullYear();
  return `${dan}.${mjesec}.${godina}`;
}
