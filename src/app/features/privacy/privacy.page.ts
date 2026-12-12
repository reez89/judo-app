import { Component, computed, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton } from '@ionic/angular/standalone';
import { ThemeService } from '../../core/services/theme.service';

/**
 * Mostra assets/privacy.html, lo stesso file che Android apre dalle impostazioni
 * dei permessi di Health Connect (PrivacyActivity): il testo esiste in un solo posto.
 */
@Component({
  selector: 'app-privacy',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton],
  template: `
    <ion-header [translucent]="true"><ion-toolbar>
      <ion-buttons slot="start"><ion-back-button defaultHref="/tabs/diario" text="Indietro"></ion-back-button></ion-buttons>
      <ion-title>Privacy</ion-title>
    </ion-toolbar></ion-header>
    <ion-content [scrollY]="false">
      <iframe [src]="pagina()" title="Informativa sulla privacy"></iframe>
    </ion-content>
  `,
  styles: [`
    iframe{ display:block; width:100%; height:100%; border:0; }
  `]
})
export class PrivacyPage {
  private sanitizer = inject(DomSanitizer);
  private theme = inject(ThemeService);

  /** Il file è nostro e fisso: cambia solo il tema, passato come #chiaro o #scuro. */
  readonly pagina = computed(() =>
    this.sanitizer.bypassSecurityTrustResourceUrl(`assets/privacy.html#${this.theme.scuro() ? 'scuro' : 'chiaro'}`));
}
