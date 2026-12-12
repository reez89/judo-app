import { Injectable, InjectionToken, computed, inject, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { StorageService } from './storage.service';

export type Tema = 'sistema' | 'chiaro' | 'scuro';

export const TEMI: readonly { valore: Tema; testo: string }[] = [
  { valore: 'sistema', testo: 'Automatico' },
  { valore: 'chiaro', testo: 'Chiaro' },
  { valore: 'scuro', testo: 'Scuro' },
];

/** La preferenza del telefono per il tema scuro (sostituibile nei test). */
export interface PreferenzaScuro {
  matches: boolean;
  addEventListener(tipo: 'change', fn: (e: { matches: boolean }) => void): void;
}

export const PREFERENZA_SCURO = new InjectionToken<PreferenzaScuro | undefined>('PREFERENZA_SCURO', {
  providedIn: 'root',
  factory: () => inject(DOCUMENT).defaultView?.matchMedia?.('(prefers-color-scheme: dark)'),
});

const CHIAVE = 'tema';
const SFONDO = { chiaro: '#f2f2f7', scuro: '#0d0b1a' };

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private storage = inject(StorageService);
  private doc = inject(DOCUMENT);
  private media = inject(PREFERENZA_SCURO);

  readonly tema = signal<Tema>('sistema');
  private sistemaScuro = signal(!!this.media?.matches);
  readonly scuro = computed(() => this.tema() === 'scuro' || (this.tema() === 'sistema' && this.sistemaScuro()));

  constructor() {
    this.media?.addEventListener('change', e => {
      this.sistemaScuro.set(e.matches);
      this.applica();
    });
    // Subito il tema del telefono, così non c'è un lampo di colore sbagliato mentre si legge la scelta salvata.
    this.applica();
  }

  /** Non rifiuta mai: un errore di lettura o della status bar non blocca l'avvio. */
  async init(): Promise<void> {
    try {
      const salvato = await this.storage.get(CHIAVE);
      if (salvato === 'sistema' || salvato === 'chiaro' || salvato === 'scuro') this.tema.set(salvato);
    } catch (err) {
      console.error('Impossibile leggere il tema salvato', err);
    }
    this.applica();
  }

  async imposta(tema: Tema): Promise<void> {
    this.tema.set(tema);
    this.applica();
    try {
      await this.storage.set(CHIAVE, tema);
    } catch (err) {
      console.error('Impossibile salvare il tema', err);
    }
  }

  private applica(): void {
    const scuro = this.scuro();
    const root = this.doc.documentElement;
    root.classList.toggle('ion-palette-dark', scuro);
    root.style.colorScheme = scuro ? 'dark' : 'light';
    this.doc.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', scuro ? SFONDO.scuro : SFONDO.chiaro));
    if (Capacitor.isNativePlatform()) {
      // Style.Dark = testo chiaro, per gli sfondi scuri.
      StatusBar.setStyle({ style: scuro ? Style.Dark : Style.Light })
        .catch(err => console.error('Impossibile impostare lo stile della status bar', err));
    }
  }
}
