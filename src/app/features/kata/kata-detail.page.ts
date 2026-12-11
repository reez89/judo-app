import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import {
  IonHeader, IonToolbar, IonContent, IonButtons, IonBackButton, IonList, IonItem, IonLabel
} from '@ionic/angular/standalone';
import { ContentService } from '../../core/services/content.service';
import { MediaComponent } from '../../shared/media/media.component';

@Component({
  selector: 'app-kata-detail',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonContent, IonButtons, IonBackButton, IonList, IonItem, IonLabel, MediaComponent],
  template: `
    <ion-header [translucent]="true"><ion-toolbar>
      <ion-buttons slot="start"><ion-back-button defaultHref="/tabs/kata" text="Kata"></ion-back-button></ion-buttons>
    </ion-toolbar></ion-header>
    <ion-content [fullscreen]="true">
      @if (kata(); as k) {
        <div class="testa">
          <app-media [items]="k.media" [altFallback]="k.nomeGiapponese" kanji="形"></app-media>
          <h1>{{ k.nomeGiapponese }}</h1>
          <p class="sottotitolo">{{ k.nomeItaliano }}</p>
          <p class="descrizione">{{ k.descrizione }}</p>
        </div>
        @for (s of k.serie; track s.titolo) {
          <div class="judo-section-head"><h2>{{ s.titolo }}</h2><span class="count">{{ s.tecniche.length }}</span></div>
          <ion-list [inset]="true" lines="inset" class="judo-group">
            @for (t of s.tecniche; track $index) {
              <ion-item><span slot="start" class="n" aria-hidden="true">{{ $index + 1 }}</span><ion-label>{{ t }}</ion-label></ion-item>
            }
          </ion-list>
        }
      } @else {
        <p class="judo-muted ion-padding">Kata non trovato.</p>
      }
    </ion-content>
  `,
  styles: [`
    .testa{ padding: 16px 16px 0; }
    h1{ margin:18px 4px 2px; font-size:30px; font-weight:800; letter-spacing:-.6px; }
    .sottotitolo{ margin:0 4px; font-size:17px; color: var(--judo-muted); }
    .descrizione{ margin:12px 4px 0; font-size:15px; line-height:1.45; }
    ion-list.judo-group ion-item{ --min-height: 50px; }
    .n{ width:26px; height:26px; border-radius:13px; margin-inline-end:12px; display:flex; align-items:center; justify-content:center;
      background: var(--judo-lavender); color: var(--judo-lavender-fg); font-size:13px; font-weight:700; }
  `]
})
export class KataDetailPage {
  private route = inject(ActivatedRoute);
  private content = inject(ContentService);
  private id = this.route.snapshot.paramMap.get('id') ?? '';
  kata = toSignal(this.content.getKataById(this.id), { initialValue: undefined });
}
