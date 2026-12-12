/** Numero del giorno di calendario locale (non dipende dall'ora né dal fuso del server). */
export function giornoLocale(data: Date): number {
  return Math.floor(Date.UTC(data.getFullYear(), data.getMonth(), data.getDate()) / 86_400_000);
}

/**
 * Sceglie in modo deterministico una tecnica per il giorno: uguale per tutta la giornata,
 * diversa il giorno dopo, e in n giorni consecutivi propone tutte le n candidate.
 */
export function tecnicaDelGiorno(data: Date, candidati: readonly string[]): string | undefined {
  if (candidati.length === 0) return undefined;
  const n = candidati.length;
  return candidati[((giornoLocale(data) % n) + n) % n];
}
