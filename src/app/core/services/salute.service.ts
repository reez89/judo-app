import { Injectable, computed, inject, signal } from '@angular/core';
import { StorageService } from './storage.service';
import { NESSUN_PERMESSO, PermessiSalute, SaluteGateway } from './salute.gateway';

/** Stato del collegamento con Health Connect, come lo mostra il Diario. */
export type StatoSalute = 'caricamento' | 'non-supportata' | 'da-installare' | 'da-collegare' | 'collegata';

const KEY_NON_ORA = 'salute-non-ora';

@Injectable({ providedIn: 'root' })
export class SaluteService {
  private gateway = inject(SaluteGateway);
  private storage = inject(StorageService);

  private _stato = signal<StatoSalute>('caricamento');
  private _permessi = signal<PermessiSalute>(NESSUN_PERMESSO);
  private _rimandata = signal(false);

  readonly stato = this._stato.asReadonly();
  readonly permessi = this._permessi.asReadonly();
  /** L'utente ha scelto "Non ora": niente card grande, resta solo il collegamento in fondo al Diario. */
  readonly rimandata = this._rimandata.asReadonly();
  readonly puoScrivere = computed(() => this._stato() === 'collegata' && this._permessi().scrittura);
  readonly puoLeggere = computed(() => this._stato() === 'collegata' && this._permessi().lettura);

  /** Non rifiuta mai: se la piattaforma non risponde, il diario resta senza collegamento. */
  async aggiorna(): Promise<void> {
    try {
      this._rimandata.set((await this.storage.get(KEY_NON_ORA)) === '1');
    } catch { /* preferenza non leggibile: mostriamo la card */ }
    try {
      const disponibilita = await this.gateway.disponibilita();
      if (disponibilita !== 'disponibile') {
        this._permessi.set(NESSUN_PERMESSO);
        this._stato.set(disponibilita);
        return;
      }
      this.imposta(await this.gateway.permessi());
    } catch (err) {
      console.error('Health Connect non risponde', err);
      this._permessi.set(NESSUN_PERMESSO);
      this._stato.set('non-supportata');
    }
  }

  /** Chiede i permessi, oppure apre il Play Store se Health Connect va installato. */
  async collega(): Promise<void> {
    try {
      if (this._stato() === 'da-installare') {
        await this.gateway.installa();
        return;
      }
      this.imposta(await this.gateway.richiediPermessi());
    } catch (err) {
      console.error('Impossibile collegare Health Connect', err);
    }
  }

  async nonOra(): Promise<void> {
    this._rimandata.set(true);
    try {
      await this.storage.set(KEY_NON_ORA, '1');
    } catch (err) {
      console.error('Impossibile salvare la preferenza', err);
    }
  }

  private imposta(p: PermessiSalute): void {
    this._permessi.set(p);
    this._stato.set(p.scrittura || p.lettura ? 'collegata' : 'da-collegare');
  }
}
