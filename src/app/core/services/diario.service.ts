import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  Allenamento, DatiAllenamento, TIPO_LABEL, fineAllenamento
} from '../models/allenamento.model';
import { ContentService } from './content.service';
import { StorageService } from './storage.service';
import { SaluteGateway, SessioneDaScrivere, SessioneEsterna } from './salute.gateway';
import { SaluteService } from './salute.service';
import { ordinaPerData, parseDiario, statisticheTecnica, trovaSovrapposto } from './diario-calcoli';
import { parseStoredIdList } from './stored-id-list';

const KEY = 'diario';
/** Sessioni esterne già importate, unite o ignorate: non vanno riproposte. */
const KEY_VISTE = 'diario-viste';
/** Sessioni nostre da cancellare in Health Connect quando sarà possibile. */
const KEY_DA_CANCELLARE = 'diario-da-cancellare';

const GIORNI_IMPORTAZIONE = 30;

/** Una sessione trovata in Health Connect, proposta all'utente. */
export interface Proposta {
  sessione: SessioneEsterna;
  /** Se c'è, la sessione si sovrappone a questo allenamento inserito a mano: si propone di unirla. */
  unisciCon?: Allenamento;
}

function nuovoId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

@Injectable({ providedIn: 'root' })
export class DiarioService {
  private storage = inject(StorageService);
  private gateway = inject(SaluteGateway);
  private salute = inject(SaluteService);
  private content = inject(ContentService);

  private _voci = signal<Allenamento[]>([]);
  private _proposte = signal<Proposta[]>([]);
  private viste: string[] = [];
  private daCancellare: string[] = [];
  private invio?: Promise<void>;
  private reinvia = false;

  private _caricato = signal(false);

  /** Dal più recente. */
  readonly voci = this._voci.asReadonly();
  /** Il diario salvato è stato letto (anche se vuoto o illeggibile). */
  readonly caricato = this._caricato.asReadonly();
  readonly proposte = this._proposte.asReadonly();

  /** Non rifiuta mai: con lo storage illeggibile il diario parte vuoto. */
  async load(): Promise<void> {
    try {
      this._voci.set(ordinaPerData(parseDiario(await this.storage.get(KEY))));
      this.viste = parseStoredIdList(await this.storage.get(KEY_VISTE));
      this.daCancellare = parseStoredIdList(await this.storage.get(KEY_DA_CANCELLARE));
    } catch (err) {
      console.error('Impossibile caricare il diario', err);
    }
    this._caricato.set(true);
  }

  voce(id: string): Allenamento | undefined {
    return this._voci().find(v => v.id === id);
  }

  statisticheTecnica(id: string): { volte: number; ultima?: string } {
    return statisticheTecnica(this._voci(), id);
  }

  /** Restituisce l'id, o undefined se il salvataggio non è riuscito. */
  async aggiungi(dati: DatiAllenamento): Promise<string | undefined> {
    const voce: Allenamento = { ...pulisci(dati), id: nuovoId(), daInviare: true };
    if (!(await this.salva([...this._voci(), voce]))) return undefined;
    await this.invia();
    return voce.id;
  }

  async modifica(id: string, dati: DatiAllenamento): Promise<boolean> {
    const voci = this._voci().map(v =>
      v.id === id ? { ...v, intensita: undefined, ...pulisci(dati), daInviare: v.collegamento?.origine !== 'esterna' } : v);
    if (!(await this.salva(voci))) return false;
    await this.invia();
    return true;
  }

  async elimina(id: string): Promise<boolean> {
    const voce = this.voce(id);
    if (!voce) return true;
    const daCancellare = voce.collegamento?.origine === 'app' ? [...this.daCancellare, voce.collegamento.id] : this.daCancellare;
    try {
      await this.storage.set(KEY_DA_CANCELLARE, JSON.stringify(daCancellare));
    } catch (err) {
      console.error('Impossibile salvare il diario', err);
      return false;
    }
    this.daCancellare = daCancellare;
    if (!(await this.salva(this._voci().filter(v => v.id !== id)))) return false;
    await this.invia();
    return true;
  }

  /**
   * Allinea Health Connect: cancella le sessioni rimosse e scrive quelle nuove o modificate
   * (una modifica è cancella + riscrivi). Non rifiuta mai: quello che non riesce resta in coda.
   */
  invia(): Promise<void> {
    if (this.invio) {
      this.reinvia = true;
      return this.invio;
    }
    this.invio = (async () => {
      do {
        this.reinvia = false;
        await this.inviaUnaVolta();
      } while (this.reinvia);
    })().finally(() => { this.invio = undefined; });
    return this.invio;
  }

  /** Cerca in Health Connect le sessioni degli ultimi 30 giorni da proporre. */
  async cercaProposte(ora = Date.now()): Promise<void> {
    if (!this.salute.puoLeggere()) {
      this._proposte.set([]);
      return;
    }
    try {
      const sessioni = await this.gateway.leggiSessioni(ora - GIORNI_IMPORTAZIONE * 86_400_000, ora);
      const collegate = new Set(this._voci().map(v => v.collegamento?.id).filter(Boolean));
      this._proposte.set(sessioni
        .filter(s => !this.viste.includes(s.id) && !collegate.has(s.id))
        .sort((a, b) => b.inizio - a.inizio)
        .map(s => ({ sessione: s, unisciCon: trovaSovrapposto(this._voci(), s.inizio, s.fine) })));
    } catch (err) {
      console.error('Impossibile leggere le sessioni da Health Connect', err);
    }
  }

  /** Aggiunge la sessione al diario, o ne unisce i dati all'allenamento sovrapposto. */
  async importa(p: Proposta): Promise<boolean> {
    const s = p.sessione;
    let salute = {};
    try {
      salute = await this.gateway.datiSalute(s.inizio, s.fine);
    } catch (err) {
      console.error('Dati salute non disponibili', err);
    }
    const unisci = p.unisciCon && this.voce(p.unisciCon.id);
    const voci = unisci
      ? this._voci().map(v => v.id === unisci.id ? { ...v, salute } : v)
      : [...this._voci(), {
          id: nuovoId(), inizio: new Date(s.inizio).toISOString(),
          durataMin: Math.max(1, Math.round((s.fine - s.inizio) / 60_000)),
          tipo: 'allenamento' as const, nota: s.note?.trim() ?? '', tecniche: [], salute,
          collegamento: { id: s.id, origine: 'esterna' as const },
        }];
    if (!(await this.segnaVista(s.id))) return false;
    return this.salva(voci);
  }

  async ignora(p: Proposta): Promise<boolean> {
    return this.segnaVista(p.sessione.id);
  }

  private async segnaVista(id: string): Promise<boolean> {
    const viste = [...this.viste, id];
    try {
      await this.storage.set(KEY_VISTE, JSON.stringify(viste));
    } catch (err) {
      console.error('Impossibile salvare il diario', err);
      return false;
    }
    this.viste = viste;
    this._proposte.update(lista => lista.filter(x => x.sessione.id !== id));
    return true;
  }

  private async inviaUnaVolta(): Promise<void> {
    if (!this.salute.puoScrivere()) return;
    for (const id of [...this.daCancellare]) {
      try {
        await this.gateway.cancella(id);
        this.daCancellare = this.daCancellare.filter(x => x !== id);
        await this.storage.set(KEY_DA_CANCELLARE, JSON.stringify(this.daCancellare));
      } catch (err) {
        console.error('Cancellazione in Health Connect non riuscita, riproverò', err);
      }
    }
    for (const voce of this._voci().filter(v => v.daInviare && v.collegamento?.origine !== 'esterna')) {
      try {
        if (voce.collegamento) await this.gateway.cancella(voce.collegamento.id);
        const id = await this.gateway.scrivi(await this.sessioneDa(voce));
        const attuale = this.voce(voce.id);
        if (!attuale) {
          // Eliminata mentre la scrivevamo: la togliamo anche da Health Connect.
          this.daCancellare = [...this.daCancellare, id];
          await this.storage.set(KEY_DA_CANCELLARE, JSON.stringify(this.daCancellare));
          this.reinvia = true;
          continue;
        }
        // Se è stata modificata nel frattempo resta daInviare e verrà riscritta al giro successivo.
        const ancoraUguale = attuale.inizio === voce.inizio && attuale.durataMin === voce.durataMin
          && attuale.tipo === voce.tipo && attuale.nota === voce.nota && attuale.tecniche.join() === voce.tecniche.join();
        await this.salva(this._voci().map(v => v.id === voce.id
          ? { ...v, collegamento: { id, origine: 'app' as const }, daInviare: !ancoraUguale } : v));
        if (!ancoraUguale) this.reinvia = true;
      } catch (err) {
        console.error('Invio a Health Connect non riuscito, riproverò', err);
      }
    }
  }

  private async sessioneDa(v: Allenamento): Promise<SessioneDaScrivere> {
    let note = v.nota.trim();
    if (v.tecniche.length) {
      let nomi = v.tecniche;
      try {
        const tutte = await firstValueFrom(this.content.getTechniques());
        nomi = v.tecniche.map(id => tutte.find(t => t.id === id)?.nomeGiapponese ?? id);
      } catch { /* restano gli id */ }
      note = [note, `Tecniche: ${nomi.join(', ')}`].filter(Boolean).join('\n\n');
    }
    return {
      inizio: new Date(v.inizio).getTime(),
      fine: fineAllenamento(v).getTime(),
      titolo: `Judo · ${TIPO_LABEL[v.tipo]}`,
      note,
    };
  }

  /** Salva e aggiorna lo stato; se lo storage fallisce lo stato non cambia. */
  private async salva(voci: Allenamento[]): Promise<boolean> {
    const ordinate = ordinaPerData(voci);
    try {
      await this.storage.set(KEY, JSON.stringify(ordinate));
    } catch (err) {
      console.error('Impossibile salvare il diario', err);
      return false;
    }
    this._voci.set(ordinate);
    return true;
  }
}

function pulisci(d: DatiAllenamento): DatiAllenamento {
  const out: DatiAllenamento = {
    inizio: d.inizio, durataMin: Math.max(1, Math.round(d.durataMin)), tipo: d.tipo,
    nota: d.nota.trim(), tecniche: [...new Set(d.tecniche)],
  };
  if (d.intensita) out.intensita = Math.min(5, Math.max(1, Math.round(d.intensita)));
  return out;
}
