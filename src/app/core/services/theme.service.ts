import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  /** Non rifiuta mai: un errore del plugin status bar non blocca l'avvio. */
  async init(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    try {
      await StatusBar.setStyle({ style: Style.Default });
    } catch (err) {
      console.error('Impossibile impostare lo stile della status bar', err);
    }
  }
}
