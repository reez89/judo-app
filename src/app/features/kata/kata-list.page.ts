import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonSearchbar,
  IonList, IonItem, IonLabel
} from '@ionic/angular/standalone';
import { ContentService } from '../../core/services/content.service';

@Component({
  selector: 'app-kata-list',
  standalone: true,
  imports: [RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonSearchbar, IonList, IonItem, IonLabel],
  template: `
    <ion-header [translucent]="true"><ion-toolbar><ion-title>Kata</ion-title></ion-toolbar></ion-header>
    <ion-content [fullscreen]="true">
      <ion-header collapse="condense"><ion-toolbar><ion-title size="large">Kata</ion-title></ion-toolbar></ion-header>
      <ion-searchbar class="judo-searchbar" placeholder="Cerca kata" (ionInput)="setQuery($any($event).target.value)"></ion-searchbar>
      @if (risultati().length > 0) {
        <ion-list [inset]="true" lines="inset" class="judo-group">
          @for (k of risultati(); track k.id) {
            <ion-item [routerLink]="['/tabs/kata', k.id]" detail>
              <div slot="start" class="judo-tile" aria-hidden="true">形</div>
              <ion-label>
                <h2>{{ k.nomeGiapponese }}</h2>
                <p>{{ k.nomeItaliano }}</p>
              </ion-label>
            </ion-item>
          }
        </ion-list>
      } @else {
        <p class="vuoto judo-muted">Nessun kata trovato.</p>
      }
    </ion-content>
  `,
  styles: [`.vuoto{ text-align:center; margin-top:40px; }`]
})
export class KataListPage {
  private content = inject(ContentService);
  private all = toSignal(this.content.getKata(), { initialValue: [] });
  private query = signal('');

  risultati = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.all().filter(k =>
      !q || `${k.nomeGiapponese} ${k.nomeItaliano}`.toLowerCase().includes(q));
  });

  setQuery(v: string) { this.query.set(v ?? ''); }
}
