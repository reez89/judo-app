import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItem, IonLabel, IonIcon
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { heartOutline } from 'ionicons/icons';
import { ContentService } from '../../core/services/content.service';
import { FavoritesService } from '../../core/services/favorites.service';
import { CINTURA_LABEL } from '../../core/models/technique.model';

@Component({
  selector: 'app-preferiti',
  standalone: true,
  imports: [RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItem, IonLabel, IonIcon],
  template: `
    <ion-header [translucent]="true"><ion-toolbar><ion-title>Preferiti</ion-title></ion-toolbar></ion-header>
    <ion-content [fullscreen]="true">
      <ion-header collapse="condense"><ion-toolbar><ion-title size="large">Preferiti</ion-title></ion-toolbar></ion-header>
      @if (preferite().length > 0) {
        <ion-list [inset]="true" lines="inset" class="judo-group">
          @for (t of preferite(); track t.id) {
            <ion-item [routerLink]="['/tabs/preferiti', t.id]" detail [class]="'belt-' + t.cintura">
              <div slot="start" class="judo-tile" aria-hidden="true">{{ t.categoria === 'nage-waza' ? '投' : '固' }}</div>
              <ion-label>
                <h2>{{ t.nomeGiapponese }}</h2>
                <p>{{ t.nomeItaliano }} · Cintura {{ cintura(t.cintura) }}</p>
              </ion-label>
            </ion-item>
          }
        </ion-list>
      } @else {
        <div class="vuoto">
          <span class="icona" aria-hidden="true"><ion-icon name="heart-outline"></ion-icon></span>
          <h2>Nessun preferito</h2>
          <p>Tocca il cuore nella scheda di una tecnica per ritrovarla qui.</p>
        </div>
      }
    </ion-content>
  `,
  styles: [`
    .vuoto{ margin: 24px 16px 0; padding: 28px 20px; border-radius:26px; background: var(--judo-surface); text-align:center; }
    .icona{ display:inline-flex; width:56px; height:56px; border-radius:28px; align-items:center; justify-content:center;
      background: var(--judo-rose); color: var(--judo-red); font-size:28px; }
    .vuoto h2{ margin:14px 0 4px; font-size:20px; font-weight:700; }
    .vuoto p{ margin:0; font-size:15px; color: var(--judo-muted); line-height:1.4; }
  `]
})
export class PreferitiPage {
  private content = inject(ContentService);
  private favorites = inject(FavoritesService);
  private all = toSignal(this.content.getTechniques(), { initialValue: [] });

  constructor() {
    addIcons({ 'heart-outline': heartOutline });
  }

  preferite = computed(() => {
    const ids = this.favorites.favorites();
    return this.all().filter(t => ids.includes(t.id));
  });

  cintura(c: keyof typeof CINTURA_LABEL): string {
    return CINTURA_LABEL[c].toLowerCase();
  }
}
