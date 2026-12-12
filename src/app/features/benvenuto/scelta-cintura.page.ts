import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { IonContent, IonIcon, NavController } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { chevronBack, checkmark } from 'ionicons/icons';
import { ContentService } from '../../core/services/content.service';
import { BeltProgressService } from '../../core/services/belt-progress.service';
import { PrimoAvvioService } from '../../core/services/primo-avvio.service';
import { BeltGrade } from '../../core/models/belt-grade.model';
import { CINTURA_LABEL } from '../../core/models/technique.model';

@Component({
  selector: 'app-scelta-cintura',
  standalone: true,
  imports: [IonContent, IonIcon, RouterLink],
  template: `
    <ion-content [fullscreen]="true">
      <div class="pagina">
        <div class="barra">
          <a class="indietro" routerLink="/benvenuto" aria-label="Indietro"><ion-icon name="chevron-back" aria-hidden="true"></ion-icon></a>
          <button type="button" class="salta" (click)="salta()">Salta</button>
        </div>
        <h1 id="titolo">Che cintura hai?</h1>
        <p class="intro">Ti mostriamo subito cosa manca alla prossima. Puoi cambiarla quando vuoi.</p>

        <div class="griglia" role="radiogroup" aria-labelledby="titolo">
          @for (g of grades(); track g.id) {
            <button type="button" role="radio" [attr.aria-checked]="g.id === scelta()"
                    [class]="'cintura belt-' + g.beltColor" [class.scelta]="g.id === scelta()" (click)="scelta.set(g.id)">
              <span class="belt-stripe" aria-hidden="true"></span>
              @if (g.id === scelta()) { <span class="spunta" aria-hidden="true"><ion-icon name="checkmark"></ion-icon></span> }
              <span class="nomi"><span class="colore">{{ label(g) }}</span><span class="grado">{{ g.gradeLabel }}</span></span>
            </button>
          }
        </div>

        <div class="fondo">
          <div class="judo-dots" aria-hidden="true"><span></span><span class="on"></span></div>
          <button type="button" class="judo-pill grande conferma" [disabled]="!sceltaGrade()" (click)="conferma()">
            {{ sceltaGrade() ? 'Continua con la ' + label(sceltaGrade()!).toLowerCase() : 'Scegli una cintura' }}
          </button>
        </div>
      </div>
    </ion-content>
  `,
  styles: [`
    .pagina{ min-height:100%; box-sizing:border-box; display:flex; flex-direction:column;
      padding: calc(var(--ion-safe-area-top, 0px) + 20px) 24px calc(var(--ion-safe-area-bottom, 0px) + 28px); }
    .barra{ display:flex; justify-content:space-between; align-items:center; }
    .indietro{ width:36px; height:36px; border-radius:18px; background: var(--ion-item-background); color: var(--ion-text-color);
      display:flex; align-items:center; justify-content:center; font-size:20px; }
    .salta{ border:0; background:none; padding:8px 0; font: 600 15px var(--ion-font-family); color: var(--judo-muted); }
    h1{ margin:24px 0 0; font-size:32px; font-weight:800; letter-spacing:-.8px; line-height:1.1; }
    .intro{ margin:10px 0 0; font-size:16px; line-height:1.45; color: var(--judo-muted); }
    .griglia{ margin-top:24px; display:grid; grid-template-columns:1fr 1fr; gap:12px; }
    .cintura{ position:relative; height:104px; box-sizing:border-box; padding:14px; border-radius:22px;
      border: 2.5px solid transparent; background: var(--ion-item-background); color: var(--ion-text-color);
      display:flex; flex-direction:column; justify-content:space-between; align-items:flex-start; text-align:left;
      font-family: var(--ion-font-family); cursor:pointer; }
    .cintura.scelta{ border-color: var(--judo-ink); background: var(--belt-bg); }
    .cintura:focus-visible{ outline: 2px solid var(--judo-purple); outline-offset: 3px; }
    .cintura .belt-stripe{ width:44px; height:14px; border-radius:7px; }
    .spunta{ position:absolute; right:12px; top:12px; width:24px; height:24px; border-radius:12px; background: var(--judo-ink);
      color: var(--judo-on-ink); display:flex; align-items:center; justify-content:center; font-size:14px; }
    .nomi{ display:flex; flex-direction:column; }
    .colore{ font-size:17px; font-weight:700; }
    .grado{ font-size:13px; color: var(--judo-muted); }
    .cintura.scelta .grado{ color: var(--belt-fg); }
    .fondo{ margin-top:auto; padding-top:24px; display:flex; flex-direction:column; align-items:center; gap:14px; }
  `]
})
export class SceltaCinturaPage {
  private content = inject(ContentService);
  private progress = inject(BeltProgressService);
  private primoAvvio = inject(PrimoAvvioService);
  private nav = inject(NavController);

  readonly grades = toSignal(this.content.getBeltGrades(), { initialValue: [] as BeltGrade[] });
  readonly scelta = signal<string | null>(this.progress.currentGradeId());
  readonly sceltaGrade = computed(() => this.grades().find(g => g.id === this.scelta()));

  constructor() {
    addIcons({ 'chevron-back': chevronBack, checkmark });
  }

  label(g: BeltGrade): string {
    return CINTURA_LABEL[g.beltColor] ?? g.beltColor;
  }

  async conferma(): Promise<void> {
    const id = this.scelta();
    if (!id) return;
    await this.progress.setCurrentGrade(id);
    await this.vaiAOggi();
  }

  async salta(): Promise<void> {
    await this.vaiAOggi();
  }

  private async vaiAOggi(): Promise<void> {
    await this.primoAvvio.completa();
    await this.nav.navigateRoot('/tabs/oggi', { animationDirection: 'forward' });
  }
}
