/**
 * Legge una lista di id salvata come JSON. Un valore assente, corrotto o di forma
 * inattesa produce una lista vuota invece di far fallire il caricamento dell'app.
 */
export function parseStoredIdList(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
