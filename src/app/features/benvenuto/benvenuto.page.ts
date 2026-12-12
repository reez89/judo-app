import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { play, checkmark, arrowForward } from 'ionicons/icons';
import { ContentService } from '../../core/services/content.service';
import { Technique } from '../../core/models/technique.model';
import { Kata } from '../../core/models/kata.model';

@Component({
  selector: 'app-benvenuto',
  standalone: true,
  imports: [IonContent, IonIcon, RouterLink],
  template: `
    <ion-content [fullscreen]="true" [scrollY]="false">
      <div class="pagina">
        <div class="hero">
          <span class="kanji" aria-hidden="true">柔道</span>
          <span class="marchio">Judo App</span>
          <ul class="numeri" aria-label="Contenuti dell'app">
            <li><span class="tile nage" aria-hidden="true">投</span><span><b>{{ nage() }}</b> proiezioni</span></li>
            <li class="alto"><span class="tile katame" aria-hidden="true">固</span><span><b>{{ katame() }}</b> controlli</span></li>
            <li><span class="tile kata" aria-hidden="true">形</span><span><b>{{ kata().length }}</b> kata</span></li>
          </ul>
        </div>

        <div class="testo">
          <h1>Il tuo judo,<br>passo dopo passo</h1>
          <p class="intro">Le tecniche del programma Kyu con i video ufficiali del Kodokan. Segna quelle che studi e guarda avvicinarsi la prossima cintura.</p>
          <ul class="punti-forza">
            <li><span class="icona lavanda" aria-hidden="true"><ion-icon name="play"></ion-icon></span>Video ufficiali del Kodokan</li>
            <li><span class="icona menta" aria-hidden="true"><ion-icon name="checkmark"></ion-icon></span>I tuoi progressi verso la prossima cintura</li>
          </ul>
          <div class="fondo">
            <div class="judo-dots" aria-hidden="true"><span class="on"></span><span></span></div>
            <a class="judo-pill grande" routerLink="/benvenuto/cintura">Inizia <ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
          </div>
        </div>
      </div>
    </ion-content>
  `,
  styles: [`
    .pagina{ min-height:100%; display:flex; flex-direction:column; background: var(--ion-background-color); }
    .hero{ position:relative; flex: 0 0 auto; height: min(51vh, 440px); overflow:hidden;
      padding: calc(var(--ion-safe-area-top, 0px) + 24px) 24px 0;
      background: linear-gradient(160deg, var(--judo-lavender) 0%, var(--judo-rose) 55%, var(--judo-peach) 100%); }
    .kanji{ position:absolute; right:-24px; top: 22%; font-family: "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif;
      font-size: 190px; font-weight:700; line-height:1; letter-spacing:-8px; white-space:nowrap; color: rgba(255,255,255,.6); }
    .marchio{ position:relative; display:inline-flex; align-items:center; height:28px; padding:0 12px; border-radius:14px;
      background: rgba(255,255,255,.75); color: #4a3f86; font-size:13px; font-weight:700; }
    .numeri{ position:absolute; left:24px; bottom:30px; margin:0; padding:0; list-style:none; display:flex; gap:10px; }
    .numeri li{ width:92px; height:116px; box-sizing:border-box; padding:12px; border-radius:22px; background:#fff; color:#1c1c1e;
      box-shadow: 0 10px 24px rgba(74,63,134,.16); display:flex; flex-direction:column; justify-content:space-between;
      font-size:13px; line-height:1.25; color:#6e6e73; }
    .numeri li b{ display:block; color:#1c1c1e; font-size:15px; }
    .numeri li.alto{ transform: translateY(-14px); }
    .tile{ width:36px; height:36px; border-radius:12px; display:flex; align-items:center; justify-content:center;
      font-family: "Hiragino Mincho ProN", "Yu Mincho", serif; font-size:18px; font-weight:700; }
    .tile.nage{ background:#fff0b3; color:#5c4700; }
    .tile.katame{ background:#ffe3cf; color:#7a3a0c; }
    .tile.kata{ background:#cff5e1; color:#1d5b35; }
    .testo{ flex:1; display:flex; flex-direction:column; padding: 28px 24px calc(var(--ion-safe-area-bottom, 0px) + 28px); }
    h1{ margin:0; font-size:32px; font-weight:800; letter-spacing:-.8px; line-height:1.1; }
    .intro{ margin:12px 0 0; font-size:16px; line-height:1.45; color: var(--judo-muted); }
    .punti-forza{ list-style:none; margin:20px 0 0; padding:0; display:flex; flex-direction:column; gap:12px; }
    .punti-forza li{ display:flex; align-items:center; gap:12px; font-size:15px; font-weight:600; }
    .icona{ width:32px; height:32px; border-radius:10px; display:flex; align-items:center; justify-content:center; font-size:16px; }
    .icona.lavanda{ background: var(--judo-lavender); color: var(--judo-lavender-fg); }
    .icona.menta{ background: var(--judo-mint); color: var(--judo-mint-fg); }
    .fondo{ margin-top:auto; padding-top:24px; display:flex; flex-direction:column; align-items:center; gap:14px; }
  `]
})
export class BenvenutoPage {
  private content = inject(ContentService);
  private techniques = toSignal(this.content.getTechniques(), { initialValue: [] as Technique[] });
  readonly kata = toSignal(this.content.getKata(), { initialValue: [] as Kata[] });
  readonly nage = computed(() => this.techniques().filter(t => t.categoria === 'nage-waza').length);
  readonly katame = computed(() => this.techniques().filter(t => t.categoria === 'katame-waza').length);

  constructor() {
    addIcons({ play, checkmark, 'arrow-forward': arrowForward });
  }
}
