import { Allenamento } from '../../core/models/allenamento.model';
import { durataTesto, perInputData, perInputOra } from './diario-formato';

export type GiornoRapido = 'oggi' | 'ieri' | 'altro';

export const INTENSITA = [
  { valore: 1, testo: 'Facile', emoji: '😌' },
  { valore: 2, testo: 'Leggero', emoji: '🙂' },
  { valore: 3, testo: 'Buono', emoji: '😤' },
  { valore: 4, testo: 'Intenso', emoji: '🔥' },
  { valore: 5, testo: 'Al limite', emoji: '🥵' },
] as const;

/** Spunti che aggiungono un titoletto alla nota. */
export const SPUNTI_NOTA = ['Cosa è andato bene', 'Da ripassare', 'Con chi'] as const;

const PASSO = 15;
const MIN = 15;
const MAX = 600;

/** Data per <input type="date"> di oggi spostata di `giorni`. */
export function spostaDaOggi(giorni: number, oggi = new Date()): string {
  const d = new Date(oggi);
  d.setDate(d.getDate() + giorni);
  return perInputData(d);
}

export function giornoRapido(data: string, oggi = new Date()): GiornoRapido {
  if (data === spostaDaOggi(0, oggi)) return 'oggi';
  if (data === spostaDaOggi(-1, oggi)) return 'ieri';
  return 'altro';
}

/** Durata al quarto d'ora successivo o precedente, tra 15 minuti e 10 ore. */
export function cambiaDurata(min: number, verso: 1 | -1): number {
  const base = verso > 0 ? Math.floor(min / PASSO) * PASSO + PASSO : Math.ceil(min / PASSO) * PASSO - PASSO;
  return Math.min(MAX, Math.max(MIN, base));
}

/** "20:30": ora di fine, vuota se data o ora non sono valide. */
export function fineOrario(data: string, ora: string, durataMin: number): string {
  const inizio = new Date(`${data}T${ora}`);
  if (!data || !ora || Number.isNaN(inizio.getTime())) return '';
  return perInputOra(new Date(inizio.getTime() + durataMin * 60_000));
}

/** Ora e durata dell'ultimo allenamento, per ripeterle con un tocco. */
export function comeUltimaVolta(voci: readonly Allenamento[]): { ora: string; durata: number; testo: string } | undefined {
  const ultimo = voci[0];
  if (!ultimo) return undefined;
  const inizio = new Date(ultimo.inizio);
  const giorno = new Intl.DateTimeFormat('it-IT', { weekday: 'long' }).format(inizio);
  const ora = perInputOra(inizio);
  return { ora, durata: ultimo.durataMin, testo: `${giorno}, ${ora} · ${durataTesto(ultimo.durataMin)}` };
}

/** Tecniche degli ultimi allenamenti (voci dalla più recente), senza doppioni. */
export function tecnicheRecenti(voci: readonly Allenamento[], quante: number): string[] {
  const ids: string[] = [];
  for (const v of voci) {
    for (const id of v.tecniche) {
      if (!ids.includes(id)) ids.push(id);
      if (ids.length >= quante) return ids;
    }
  }
  return ids;
}
