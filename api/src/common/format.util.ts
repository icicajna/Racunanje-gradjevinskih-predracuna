/** Formatira broj u bosanski format "1.234,56 KM" (ili bez KM sufiksa). */
export function formatirajBrojKM(value: string | number, saSufiksom = true): string {
  const n = Number(value);
  const fiksno = n.toFixed(2);
  const negativan = fiksno.startsWith("-");
  const [cio, decimalni] = (negativan ? fiksno.slice(1) : fiksno).split(".");
  const grupisano = cio.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const rezultat = `${negativan ? "-" : ""}${grupisano},${decimalni}`;
  return saSufiksom ? `${rezultat} KM` : rezultat;
}

/** Formatira datum u "dd.mm.yyyy". */
export function formatirajDatum(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const dan = String(d.getDate()).padStart(2, "0");
  const mjesec = String(d.getMonth() + 1).padStart(2, "0");
  const godina = d.getFullYear();
  return `${dan}.${mjesec}.${godina}`;
}
