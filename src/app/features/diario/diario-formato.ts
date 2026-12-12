const MESI = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];

/** "45 min", "1 h", "1 h 30" */
export function durataTesto(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m}` : `${h} h`;
}

export function nomeMese(anno: number, mese: number, oggi = new Date()): string {
  return anno === oggi.getFullYear() ? MESI[mese] : `${MESI[mese]} ${anno}`;
}

/** "lun 9 dic" */
export function giornoBreve(d: Date | string | number): string {
  return new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(d)).replace(/\./g, '');
}

/** "9 dicembre" */
export function giornoLungo(d: Date | string | number): string {
  return new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long' }).format(new Date(d));
}

/** "19:05" */
export function orario(d: Date | string | number): string {
  return new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' }).format(new Date(d));
}

/** Valori per <input type="date"> e <input type="time">, nell'ora locale. */
export function perInputData(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function perInputOra(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Da data e ora locali a ISO; undefined se non valide. */
export function daInput(data: string, ora: string): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || !/^\d{2}:\d{2}$/.test(ora)) return undefined;
  const d = new Date(`${data}T${ora}`);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}
