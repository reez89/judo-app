import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonContent, IonButtons, IonBackButton,
  IonButton, IonIcon
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { heart, heartOutline, checkmark, journalOutline, chevronForward } from 'ionicons/icons';
import { ContentService } from '../../core/services/content.service';
import { FavoritesService } from '../../core/services/favorites.service';
import { BeltProgressService } from '../../core/services/belt-progress.service';
import { MediaComponent } from '../../shared/media/media.component';
import { CategoryChipComponent } from '../../shared/category-chip/category-chip.component';
import { BeltBadgeComponent } from '../../shared/belt-badge/belt-badge.component';
import { Technique } from '../../core/models/technique.model';
import { DiarioService } from '../../core/services/diario.service';
import { giornoLungo } from '../diario/diario-formato';

/** Le didascalie dei video Kodokan iniziano col nome in kanji ("大外刈 / O-soto-gari"). */
export function kanjiDaDidascalia(t: Technique | undefined): string {
  const didascalia = t?.media.find(m => m.tipo === 'video')?.didascalia ?? '';
  const primo = didascalia.split('/')[0].trim();
  return /[぀-ヿ一-鿿]/.test(primo) ? primo : '';
}

/**
 * Dove porta "indietro" se la scheda è stata aperta direttamente (deep link).
 * La scheda esiste in tre sezioni: Tecniche, Preferiti e dentro un grado di Cinture;
 * restando nella sezione di partenza, la cronologia della sezione non cambia.
 */
export function ritornoDa(url: string): { href: string; testo: string } {
  const path = url.split(/[?#]/)[0];
  const grado = /^\/tabs\/cinture\/([^/]+)\/tecnica\//.exec(path);
  if (grado) return { href: `/tabs/cinture/${grado[1]}`, testo: 'Cinture' };
  if (path.startsWith('/tabs/preferiti/')) return { href: '/tabs/preferiti', testo: 'Preferiti' };
  if (path.startsWith('/tabs/oggi/')) return { href: '/tabs/oggi', testo: 'Oggi' };
  return { href: '/tabs/tecniche', testo: 'Tecniche' };
}

const TINTE_PASSI =['passo-lavanda', 'passo-menta', 'passo-pesca'];

@Component({
  selector: 'app-tecnica-detail',
  standalone: true,
  imports: [
    IonHeader, IonToolbar, IonContent, IonButtons, IonBackButton,
    IonButton, IonIcon, MediaComponent, CategoryChipComponent, BeltBadgeComponent, RouterLink
  ],
  template: `
    <ion-header [translucent]="true"><ion-toolbar>
      <ion-buttons slot="start"><ion-back-button [defaultHref]="indietro.href" [text]="indietro.testo"></ion-back-button></ion-buttons>
      <ion-buttons slot="end">
        <ion-button
          class="fav-btn"
          [attr.aria-label]="isFav() ? 'Rimuovi dai preferiti' : 'Aggiungi ai preferiti'"
          [attr.aria-pressed]="isFav() ? 'true' : 'false'"
          (click)="toggleFav()">
          <ion-icon slot="icon-only" aria-hidden="true" [name]="isFav() ? 'heart' : 'heart-outline'"></ion-icon>
        </ion-button>
      </ion-buttons>
    </ion-toolbar></ion-header>
    <ion-content [fullscreen]="true" class="ion-padding">
      @if (tecnica(); as t) {
        <div [class]="'belt-' + t.cintura">
          <app-media [items]="t.media" [altFallback]="t.nomeGiapponese" [kanji]="kanji()"></app-media>
        </div>
        <h1>{{ t.nomeGiapponese }}</h1>
        <p class="sottotitolo">{{ t.nomeItaliano }}</p>
        <div class="badges">
          <app-category-chip [categoria]="t.categoria"></app-category-chip>
          <app-belt-badge [cintura]="t.cintura"></app-belt-badge>
        </div>
        <p class="descrizione">{{ t.descrizione }}</p>

        @if (t.passaggi.length > 0) {
          <h2>Passaggi</h2>
          <ol class="passi">
            @for (p of t.passaggi; track $index) {
              <li [class]="tinta($index)"><span class="num" aria-hidden="true">{{ $index + 1 }}</span><span>{{ p }}</span></li>
            }
          </ol>
        }

        @if (provata(); as p) {
          <a class="provata" routerLink="/tabs/diario" [queryParams]="{ tecnica: t.id }">
            <span class="icona" aria-hidden="true"><ion-icon name="journal-outline"></ion-icon></span>
            <span>Provata in {{ p.volte }} {{ p.volte === 1 ? 'allenamento' : 'allenamenti' }} · ultima volta il {{ p.ultima }}</span>
            <ion-icon name="chevron-forward" aria-hidden="true"></ion-icon>
          </a>
        }

        <div slot="fixed" class="judo-fab-bar">
          <button type="button" class="judo-pill studiata-btn"
            [attr.aria-pressed]="isStudiata() ? 'true' : 'false'"
            (click)="toggleStudiata()">
            <span class="check" [class.on]="isStudiata()" aria-hidden="true"><ion-icon name="checkmark"></ion-icon></span>
            {{ isStudiata() ? 'Studiata' : 'Segna come studiata' }}
          </button>
        </div>
      } @else {
        <p class="judo-muted">Tecnica non trovata.</p>
      }
    </ion-content>
  `,
  styles: [`
    .fav-btn ion-icon{ color: var(--judo-red); }
    h1{ margin:18px 4px 2px; font-size:30px; font-weight:800; letter-spacing:-.6px; }
    .sottotitolo{ margin:0 4px; font-size:17px; color: var(--judo-muted); }
    .badges{ display:flex; flex-wrap:wrap; gap:8px; margin:12px 4px; }
    .descrizione{ margin:4px 4px 0; font-size:15px; line-height:1.45; }
    h2{ margin:22px 4px 8px; font-size:20px; font-weight:700; letter-spacing:-.3px; }
    .passi{ list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:8px; }
    .passi li{ display:flex; gap:12px; align-items:center; padding:12px; border-radius:20px; font-size:15px; font-weight:500; line-height:1.35; }
    .passi .num{ flex:none; width:36px; height:36px; border-radius:12px; background: var(--judo-surface);
      display:flex; align-items:center; justify-content:center; font-weight:800; font-size:16px; }
    .passo-lavanda{ background: var(--judo-lavender); color: var(--judo-lavender-fg); }
    .passo-menta{ background: var(--judo-mint); color: var(--judo-mint-fg); }
    .passo-pesca{ background: var(--judo-peach); color: var(--judo-peach-fg); }
    .passi .num{ color: var(--ion-text-color); }
    .check{ width:26px; height:26px; border-radius:13px; display:flex; align-items:center; justify-content:center;
      background: var(--judo-mint); color: var(--judo-mint-fg); font-size:16px; }
    .check.on{ background: var(--judo-green); color: #fff; }
    .provata{ display:flex; align-items:center; gap:12px; margin:18px 0 0; padding:12px 14px; border-radius:20px;
      background: var(--judo-surface); color: var(--ion-text-color); text-decoration:none; font-size:15px; font-weight:500; }
    .provata > span:nth-child(2){ flex:1; }
    .provata .icona{ display:flex; flex:none; width:36px; height:36px; border-radius:12px; align-items:center; justify-content:center;
      background: var(--judo-peach); color: var(--judo-peach-fg); font-size:18px; }
    .provata > ion-icon{ color: var(--judo-chevron); }
  `]
})
export class TecnicaDetailPage {
  private route = inject(ActivatedRoute);
  private content = inject(ContentService);
  private favorites = inject(FavoritesService);
  private progress = inject(BeltProgressService);
  private diario = inject(DiarioService);
  private id = this.route.snapshot.paramMap.get('id') ?? '';
  readonly indietro = ritornoDa(inject(Router).url);

  constructor() {
    addIcons({ heart, 'heart-outline': heartOutline, checkmark, 'journal-outline': journalOutline, 'chevron-forward': chevronForward });
  }

  tecnica = toSignal(this.content.getTechnique(this.id), { initialValue: undefined });
  kanji = computed(() => kanjiDaDidascalia(this.tecnica()));
  // Derivati dai servizi: restano corretti anche se i dati salvati arrivano
  // dopo l'apertura della pagina (deep link, refresh, avvio a freddo).
  isFav = computed(() => this.favorites.favorites().includes(this.id));
  isStudiata = computed(() => this.progress.studiedTechniqueIds().includes(this.id));
  /** Quante volte compare nel diario; null se mai provata. */
  provata = computed(() => {
    const s = this.diario.statisticheTecnica(this.id);
    return s.volte && s.ultima ? { volte: s.volte, ultima: giornoLungo(s.ultima) } : null;
  });

  tinta(i: number): string {
    return TINTE_PASSI[i % TINTE_PASSI.length];
  }

  toggleFav(): Promise<void> {
    return this.favorites.toggle(this.id);
  }

  toggleStudiata(): Promise<void> {
    return this.progress.toggleStudied(this.id);
  }
}
