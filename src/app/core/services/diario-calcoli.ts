import { Allenamento, TIPI_ALLENAMENTO, TipoAllenamento, fineAllenamento } from '../models/allenamento.model';

export interface RiepilogoMese {
  allenamenti: number;
  minuti: number;
  /** Le tecniche più provate nel mese, al massimo tre. */
  tecnicheTop: { id: string; volte: number }[];
}

export interface GruppoMese {
  /** "2026-12" */
  chiave: string;
  anno: number;
  /** 0–11 */
  mese: number;
  voci: Allenamento[];
}

/** Dal più recente al più vecchio. */
export function ordinaPerData(voci: readonly Allenamento[]): Allenamento[] {
  return [...voci].sort((a, b) => new Date(b.inizio).getTime() - new Date(a.inizio).getTime());
}

export function riepilogoMese(voci: readonly Allenamento[], anno: number, mese: number): RiepilogoMese {
  const delMese = voci.filter(v => {
    const d = new Date(v.inizio);
    return d.getFullYear() === anno && d.getMonth() === mese;
  });
  const conteggio = new Map<string, number>();
  for (const v of delMese) for (const id of new Set(v.tecniche)) conteggio.set(id, (conteggio.get(id) ?? 0) + 1);
  const tecnicheTop = [...conteggio.entries()]
    .map(([id, volte]) => ({ id, volte }))
    .sort((a, b) => b.volte - a.volte || a.id.localeCompare(b.id))
    .slice(0, 3);
  return { allenamenti: delMese.length, minuti: delMese.reduce((s, v) => s + v.durataMin, 0), tecnicheTop };
}

export function statisticheTecnica(voci: readonly Allenamento[], id: string): { volte: number; ultima?: string } {
  const con = ordinaPerData(voci.filter(v => v.tecniche.includes(id)));
  return { volte: con.length, ultima: con[0]?.inizio };
}

export function raggruppaPerMese(voci: readonly Allenamento[]): GruppoMese[] {
  const gruppi: GruppoMese[] = [];
  for (const v of ordinaPerData(voci)) {
    const d = new Date(v.inizio);
    const chiave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    let g = gruppi.find(x => x.chiave === chiave);
    if (!g) gruppi.push(g = { chiave, anno: d.getFullYear(), mese: d.getMonth(), voci: [] });
    g.voci.push(v);
  }
  return gruppi;
}

/**
 * L'allenamento inserito a mano che si sovrappone di più all'intervallo dato,
 * candidato a ricevere i dati di una sessione dell'orologio. Esclude quelli
 * importati da altre app e quelli che hanno già dati salute.
 */
export function trovaSovrapposto(voci: readonly Allenamento[], inizio: number, fine: number): Allenamento | undefined {
  let migliore: Allenamento | undefined;
  let massimo = 0;
  for (const v of voci) {
    if (v.collegamento?.origine === 'esterna' || v.salute) continue;
    const a = new Date(v.inizio).getTime();
    const b = fineAllenamento(v).getTime();
    const sovrapposizione = Math.min(b, fine) - Math.max(a, inizio);
    if (sovrapposizione > massimo) { massimo = sovrapposizione; migliore = v; }
  }
  return migliore;
}

/** Toglie le chiavi senza valore (frequenza o calorie non disponibili). */
export function senzaVuoti<T extends object>(o: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) if (v !== undefined) out[k] = v;
  return out as T;
}

function numeroPositivo(x: unknown): number | undefined {
  return typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : undefined;
}

/** Legge il diario salvato; scarta le voci malformate invece di far fallire il caricamento. */
export function parseDiario(raw: string | null): Allenamento[] {
  if (!raw) return [];
  let dati: unknown;
  try { dati = JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(dati)) return [];
  const voci: Allenamento[] = [];
  for (const x of dati) {
    if (!x || typeof x !== 'object') continue;
    const o = x as Record<string, unknown>;
    if (typeof o['id'] !== 'string' || typeof o['inizio'] !== 'string' || Number.isNaN(Date.parse(o['inizio']))) continue;
    const durataMin = numeroPositivo(o['durataMin']);
    if (durataMin === undefined) continue;
    const tipo = TIPI_ALLENAMENTO.includes(o['tipo'] as TipoAllenamento) ? (o['tipo'] as TipoAllenamento) : 'allenamento';
    const voce: Allenamento = {
      id: o['id'], inizio: o['inizio'], durataMin, tipo,
      nota: typeof o['nota'] === 'string' ? o['nota'] : '',
      tecniche: Array.isArray(o['tecniche']) ? o['tecniche'].filter((t): t is string => typeof t === 'string') : [],
    };
    const intensita = numeroPositivo(o['intensita']);
    if (intensita !== undefined && intensita >= 1 && intensita <= 5) voce.intensita = Math.round(intensita);
    const s = o['salute'];
    if (s && typeof s === 'object') {
      const r = s as Record<string, unknown>;
      voce.salute = senzaVuoti({ fcMedia: numeroPositivo(r['fcMedia']), fcMax: numeroPositivo(r['fcMax']), calorie: numeroPositivo(r['calorie']) });
    }
    const c = o['collegamento'];
    if (c && typeof c === 'object') {
      const r = c as Record<string, unknown>;
      if (typeof r['id'] === 'string' && (r['origine'] === 'app' || r['origine'] === 'esterna')) {
        voce.collegamento = { id: r['id'], origine: r['origine'] };
      }
    }
    if (o['daInviare'] === true) voce.daInviare = true;
    voci.push(voce);
  }
  return voci;
}
