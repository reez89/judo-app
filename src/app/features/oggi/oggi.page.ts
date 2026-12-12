import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { play, arrowForward, shuffle, heart, checkmarkCircle } from 'ionicons/icons';
import { ContentService } from '../../core/services/content.service';
import { BeltProgressService } from '../../core/services/belt-progress.service';
import { FavoritesService } from '../../core/services/favorites.service';
import { tecnicaDelGiorno } from '../../core/services/tecnica-del-giorno';
import { BeltGrade } from '../../core/models/belt-grade.model';
import { CINTURA_LABEL, Technique } from '../../core/models/technique.model';
import { kanjiDaDidascalia } from '../tecniche/tecnica-detail.page';

@Component({
  selector: 'app-oggi',
  standalone: true,
  imports: [IonContent, IonIcon, RouterLink],
  template: `
    <ion-content [fullscreen]="true">
      <div class="testata">
        <div>
          <span class="data">{{ data }}</span>
          <h1>Oggi</h1>
        </div>
        @if (attuale(); as a) {
          <a [class]="'grado belt-' + a.beltColor" routerLink="/tabs/cinture" [attr.aria-label]="'Cintura ' + label(a).toLowerCase() + ', ' + a.gradeLabel">
            <span class="belt-stripe" aria-hidden="true"></span>{{ a.gradeLabel }}
          </a>
        }
      </div>

      @if (delGiorno(); as t) {
        <a [class]="'giorno belt-' + t.cintura" [routerLink]="['/tabs/oggi', t.id]" [attr.aria-label]="'Tecnica del giorno: ' + t.nomeGiapponese">
          @if (kanji(); as k) { <span class="kanji" aria-hidden="true">{{ k }}</span> }
          <span class="etichetta">Tecnica del giorno</span>
          <span class="play" aria-hidden="true"><ion-icon [name]="haVideo() ? 'play' : 'arrow-forward'"></ion-icon></span>
          <span class="nomi">
            <span class="nome">{{ t.nomeGiapponese }}</span>
            <span class="it">{{ t.nomeItaliano }}</span>
            <span class="chips">
              <span class="judo-chip" [class.nage]="t.categoria === 'nage-waza'" [class.katame]="t.categoria === 'katame-waza'">{{ t.categoria === 'nage-waza' ? 'Nage-waza' : 'Katame-waza' }}</span>
              @if (progress.isStudied(t.id)) { <span class="judo-chip studiata"><ion-icon name="checkmark-circle" aria-hidden="true"></ion-icon>Studiata</span> }
              @else if (haVideo()) { <span class="judo-chip video">Video</span> }
            </span>
          </span>
        </a>
      }

      @if (prossimo(); as p) {
        <div class="progresso">
          <div class="anello" role="img" [attr.aria-label]="p.done + ' tecniche studiate su ' + p.total" [style.--perc]="p.perc">
            <span>{{ p.done }}/{{ p.total }}</span>
          </div>
          <div class="testi">
            <span class="verso">Verso la cintura {{ label(p.grade).toLowerCase() }}</span>
            @if (p.next; as n) { <span class="prossima">Prossima: {{ n.nomeGiapponese }}</span> }
            @else { <span class="prossima">Programma completato</span> }
          </div>
          @if (p.next; as n) {
            <a class="vai" [routerLink]="['/tabs/oggi', n.id]" [attr.aria-label]="'Continua con ' + n.nomeGiapponese">
              <ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
          }
        </div>
      } @else if (!attuale()) {
        <a class="progresso imposta" routerLink="/tabs/cinture">
          <div class="testi">
            <span class="verso">I tuoi progressi</span>
            <span class="prossima">Imposta la tua cintura</span>
          </div>
          <span class="vai" aria-hidden="true"><ion-icon name="arrow-forward"></ion-icon></span>
        </a>
      }

      <div class="scorciatoie">
        <button type="button" class="scorciatoia ripasso" (click)="ripasso()" [disabled]="studiate() === 0">
          <ion-icon name="shuffle" aria-hidden="true"></ion-icon>
          <span><span class="titolo">Ripasso</span>
            <span class="sotto">{{ studiate() === 0 ? 'Studia la prima tecnica' : studiate() === 1 ? '1 tecnica studiata' : studiate() + ' tecniche studiate' }}</span></span>
        </button>
        <a class="scorciatoia preferiti" routerLink="/tabs/preferiti">
          <ion-icon name="heart" aria-hidden="true"></ion-icon>
          <span><span class="titolo">Preferiti</span>
            <span class="sotto">{{ preferiti() === 0 ? 'Ancora nessuno' : preferiti() === 1 ? '1 tecnica' : preferiti() + ' tecniche' }}</span></span>
        </a>
      </div>
    </ion-content>
  `,
  styles: [`
    .testata{ display:flex; justify-content:space-between; align-items:flex-end; padding: calc(var(--ion-safe-area-top, 0px) + 20px) 20px 0; }
    .data{ display:block; font-size:13px; font-weight:600; color: var(--judo-muted); text-transform:uppercase; letter-spacing:.4px; }
    h1{ margin:2px 0 0; font-size:34px; font-weight:800; letter-spacing:-.8px; }
    .grado{ height:30px; padding:0 12px 0 8px; border-radius:15px; background: var(--ion-item-background); color: var(--ion-text-color);
      display:flex; align-items:center; gap:8px; font-size:13px; font-weight:700; text-decoration:none; }
    .grado .belt-stripe{ width:24px; height:9px; border-radius:5px; }

    .giorno{ position:relative; display:block; height:300px; margin:14px 16px 0; border-radius:28px; overflow:hidden;
      background: var(--belt-bg, var(--judo-peach)); color: var(--ion-text-color); text-decoration:none; }
    .kanji{ position:absolute; right:-14px; top:-18px; font-family: "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif;
      font-size:170px; font-weight:700; line-height:1; white-space:nowrap; color: rgba(255,255,255,.6); }
    .etichetta{ position:absolute; left:18px; top:18px; height:26px; padding:0 10px; border-radius:13px; background: rgba(255,255,255,.75);
      color: var(--belt-fg); font-size:12px; font-weight:700; display:flex; align-items:center; text-transform:uppercase; letter-spacing:.4px; }
    .play{ position:absolute; right:18px; bottom:18px; width:58px; height:58px; border-radius:29px; background: var(--judo-ink);
      color: var(--judo-on-ink); display:flex; align-items:center; justify-content:center; font-size:22px; box-shadow: 0 10px 22px rgba(0,0,0,.25); }
    .nomi{ position:absolute; left:18px; right:96px; bottom:18px; display:flex; flex-direction:column; gap:4px; }
    .nome{ font-size:30px; font-weight:800; letter-spacing:-.8px; line-height:1.05; }
    .it{ font-size:15px; color: var(--belt-fg); }
    .chips{ margin-top:6px; display:flex; gap:6px; flex-wrap:wrap; }
    .chips .judo-chip{ height:24px; padding:0 9px; font-size:12px; }
    .judo-chip.nage{ background: var(--judo-mint); color: var(--judo-mint-fg); }
    .judo-chip.katame{ background: rgba(255,255,255,.75); color: var(--belt-fg); }
    .judo-chip.video{ background: rgba(255,255,255,.75); color: var(--belt-fg); }
    .judo-chip.studiata{ background: var(--judo-mint); color: var(--judo-mint-fg); gap:4px; }

    .progresso{ display:flex; align-items:center; gap:14px; margin:14px 16px 0; padding:16px; border-radius:24px;
      background: var(--judo-lavender); color: var(--ion-text-color); text-decoration:none; }
    .anello{ flex:none; width:58px; height:58px; border-radius:29px; display:flex; align-items:center; justify-content:center;
      background: conic-gradient(var(--judo-lavender-strong) calc(var(--perc) * 1%), rgba(255,255,255,.85) 0); }
    .anello span{ width:44px; height:44px; border-radius:22px; background: var(--judo-lavender); display:flex; align-items:center;
      justify-content:center; font-size:14px; font-weight:800; }
    .testi{ flex:1; min-width:0; display:flex; flex-direction:column; gap:2px; }
    .verso{ font-size:13px; font-weight:600; color: var(--judo-lavender-fg); }
    .prossima{ font-size:16px; font-weight:700; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .vai{ flex:none; width:44px; height:44px; border-radius:22px; background: var(--judo-ink); color: var(--judo-on-ink);
      display:flex; align-items:center; justify-content:center; font-size:18px; }

    .scorciatoie{ display:grid; grid-template-columns:1fr 1fr; gap:12px; margin:14px 16px 0; }
    .scorciatoia{ height:92px; box-sizing:border-box; padding:14px; border-radius:22px; border:0; text-align:left;
      display:flex; flex-direction:column; justify-content:space-between; align-items:flex-start;
      font-family: var(--ion-font-family); text-decoration:none; cursor:pointer; }
    .scorciatoia ion-icon{ font-size:22px; }
    .scorciatoia .titolo{ display:block; font-size:16px; font-weight:700; color: var(--ion-text-color); }
    .scorciatoia .sotto{ font-size:13px; }
    .scorciatoia:disabled{ cursor:default; opacity:.7; }
    .ripasso{ background: var(--judo-mint); color: var(--judo-mint-fg); }
    .preferiti{ background: var(--judo-rose); color: var(--judo-red); }
    .giorno:focus-visible, .vai:focus-visible, .scorciatoia:focus-visible, .grado:focus-visible{ outline:2px solid var(--judo-purple); outline-offset:3px; }
  `]
})
export class OggiPage {
  private content = inject(ContentService);
  protected progress = inject(BeltProgressService);
  private favorites = inject(FavoritesService);
  private router = inject(Router);

  readonly data = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

  private techniques = toSignal(this.content.getTechniques(), { initialValue: [] as Technique[] });
  private grades = toSignal(this.content.getBeltGrades(), { initialValue: [] as BeltGrade[] });

  constructor() {
    addIcons({ play, 'arrow-forward': arrowForward, shuffle, heart, 'checkmark-circle': checkmarkCircle });
  }

  readonly attuale = computed(() => this.grades().find(g => g.id === this.progress.currentGradeId()));

  /** Dalla prossima cintura se c'è (o, senza cintura impostata, dalla prima); altrimenti da tutte. */
  readonly delGiorno = computed(() => {
    const all = this.techniques();
    const grades = this.grades();
    const fonte = this.progress.nextGrade(grades) ?? (this.attuale() ? undefined : [...grades].sort((a, b) => a.order - b.order)[0]);
    const daGrado = fonte ? this.progress.techniqueIdsFor(fonte).filter(id => all.some(t => t.id === id)) : [];
    const id = tecnicaDelGiorno(new Date(), daGrado.length ? daGrado : all.map(t => t.id));
    return all.find(t => t.id === id);
  });

  readonly kanji = computed(() => kanjiDaDidascalia(this.delGiorno()));
  readonly haVideo = computed(() => !!this.delGiorno()?.media.some(m => m.tipo === 'video' || m.tipo === 'youtube'));

  readonly prossimo = computed(() => {
    this.progress.studiedTechniqueIds();
    const grade = this.progress.nextGrade(this.grades());
    if (!grade) return null;
    const { done, total } = this.progress.progressFor(grade);
    const nextId = this.progress.nextToStudy(grade);
    return { grade, done, total, perc: total ? Math.round((done / total) * 100) : 0, next: this.techniques().find(t => t.id === nextId) };
  });

  readonly studiate = computed(() => this.progress.studiedTechniqueIds().length);
  readonly preferiti = computed(() => this.favorites.favorites().length);

  label(g: BeltGrade): string {
    return CINTURA_LABEL[g.beltColor] ?? g.beltColor;
  }

  /** Apre a caso una delle tecniche già studiate. */
  ripasso(random: () => number = Math.random): void {
    const ids = this.progress.studiedTechniqueIds();
    if (!ids.length) return;
    const id = ids[Math.floor(random() * ids.length) % ids.length];
    this.router.navigate(['/tabs/oggi', id]);
  }
}
