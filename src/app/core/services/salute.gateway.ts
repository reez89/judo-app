import { Injectable } from '@angular/core';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { DatiSalute } from '../models/allenamento.model';
import { senzaVuoti } from './diario-calcoli';

export type DisponibilitaSalute = 'disponibile' | 'da-installare' | 'non-supportata';

export interface PermessiSalute {
  scrittura: boolean;
  lettura: boolean;
  frequenza: boolean;
  calorie: boolean;
}

export const NESSUN_PERMESSO: PermessiSalute = { scrittura: false, lettura: false, frequenza: false, calorie: false };

/** Tempi in millisecondi dall'epoca. */
export interface SessioneDaScrivere {
  inizio: number;
  fine: number;
  titolo: string;
  note: string;
}

export interface SessioneEsterna {
  id: string;
  inizio: number;
  fine: number;
  titolo?: string;
  note?: string;
  tipo: 'arti-marziali' | 'altro';
}

/**
 * Il confine con la piattaforma salute del telefono. Oggi l'unica implementazione
 * reale è Health Connect (Android); Apple Salute avrà la sua con la stessa interfaccia.
 */
@Injectable({ providedIn: 'root', useFactory: creaSaluteGateway })
export abstract class SaluteGateway {
  abstract disponibilita(): Promise<DisponibilitaSalute>;
  abstract permessi(): Promise<PermessiSalute>;
  abstract richiediPermessi(): Promise<PermessiSalute>;
  /** Apre il Play Store sulla pagina di Health Connect. */
  abstract installa(): Promise<void>;
  /** Restituisce l'id della sessione creata. */
  abstract scrivi(sessione: SessioneDaScrivere): Promise<string>;
  abstract cancella(id: string): Promise<void>;
  /** Sessioni di altre app (arti marziali o "altro allenamento") nell'intervallo. */
  abstract leggiSessioni(da: number, a: number): Promise<SessioneEsterna[]>;
  abstract datiSalute(inizio: number, fine: number): Promise<DatiSalute>;
}

export function creaSaluteGateway(): SaluteGateway {
  return Capacitor.getPlatform() === 'android' ? new HealthConnectGateway() : new NessunaSaluteGateway();
}

/** Web e piattaforme non ancora supportate: il diario funziona, senza collegamento. */
export class NessunaSaluteGateway extends SaluteGateway {
  async disponibilita(): Promise<DisponibilitaSalute> { return 'non-supportata'; }
  async permessi(): Promise<PermessiSalute> { return NESSUN_PERMESSO; }
  async richiediPermessi(): Promise<PermessiSalute> { return NESSUN_PERMESSO; }
  async installa(): Promise<void> { /* niente da installare */ }
  async scrivi(): Promise<string> { throw new Error('Piattaforma salute non disponibile'); }
  async cancella(): Promise<void> { throw new Error('Piattaforma salute non disponibile'); }
  async leggiSessioni(): Promise<SessioneEsterna[]> { return []; }
  async datiSalute(): Promise<DatiSalute> { return {}; }
}

/** Il plugin nativo in android/app/src/main/java/.../HealthConnectPlugin.kt */
interface HealthConnectPlugin {
  disponibilita(): Promise<{ stato: DisponibilitaSalute }>;
  permessi(): Promise<{ concessi: string[] }>;
  richiediPermessi(): Promise<{ concessi: string[] }>;
  installa(): Promise<void>;
  scrivi(s: SessioneDaScrivere): Promise<{ id: string }>;
  cancella(o: { id: string }): Promise<void>;
  leggiSessioni(o: { da: number; a: number }): Promise<{ sessioni: SessioneEsterna[] }>;
  datiSalute(o: { inizio: number; fine: number }): Promise<{ fcMedia?: number; fcMax?: number; calorie?: number }>;
}

const P = 'android.permission.health.';

export function permessiDa(concessi: readonly string[]): PermessiSalute {
  return {
    scrittura: concessi.includes(P + 'WRITE_EXERCISE'),
    lettura: concessi.includes(P + 'READ_EXERCISE'),
    frequenza: concessi.includes(P + 'READ_HEART_RATE'),
    calorie: concessi.includes(P + 'READ_TOTAL_CALORIES_BURNED'),
  };
}

export class HealthConnectGateway extends SaluteGateway {
  private plugin = registerPlugin<HealthConnectPlugin>('HealthConnect');

  async disponibilita(): Promise<DisponibilitaSalute> { return (await this.plugin.disponibilita()).stato; }
  async permessi(): Promise<PermessiSalute> { return permessiDa((await this.plugin.permessi()).concessi); }
  async richiediPermessi(): Promise<PermessiSalute> { return permessiDa((await this.plugin.richiediPermessi()).concessi); }
  installa(): Promise<void> { return this.plugin.installa(); }
  async scrivi(s: SessioneDaScrivere): Promise<string> { return (await this.plugin.scrivi(s)).id; }
  cancella(id: string): Promise<void> { return this.plugin.cancella({ id }); }
  async leggiSessioni(da: number, a: number): Promise<SessioneEsterna[]> { return (await this.plugin.leggiSessioni({ da, a })).sessioni; }
  async datiSalute(inizio: number, fine: number): Promise<DatiSalute> {
    const r = await this.plugin.datiSalute({ inizio, fine });
    return senzaVuoti({ fcMedia: r.fcMedia, fcMax: r.fcMax, calorie: r.calorie });
  }
}
