import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItem, IonLabel,
  IonButtons, IonButton, IonIcon, ActionSheetController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { checkmark, arrowForward } from 'ionicons/icons';
import { ContentService } from '../../core/services/content.service';
import { BeltProgressService } from '../../core/services/belt-progress.service';
import { BeltGrade } from '../../core/models/belt-grade.model';
import { CINTURA_LABEL, Technique } from '../../core/models/technique.model';

@Component({
  selector: 'app-belt-grade-list',
  standalone: true,
  imports: [
    RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItem, IonLabel,
    IonButtons, IonButton, IonIcon
  ],
  template: `
    <ion-header [translucent]="true"><ion-toolbar>
      <ion-title>Cinture</ion-title>
      <ion-buttons slot="end">
        <ion-button (click)="apriSelezioneCintura()">Cambia cintura</ion-button>
      </ion-buttons>
    </ion-toolbar></ion-header>
    <ion-content [fullscreen]="true">
      <ion-header collapse="condense"><ion-toolbar><ion-title size="large">Cinture</ion-title></ion-toolbar></ion-header>

      <div class="progress-card">
        @if (prossimo(); as p) {
          <span class="eyebrow">Verso la cintura {{ label(p.grade).toLowerCase() }} · {{ p.grade.gradeLabel }}</span>
          <span class="big">{{ p.done }}<span class="of">/{{ p.total }} tecniche</span></span>
          @if (p.total > 0) {
            <div class="segments" role="img" [attr.aria-label]="p.done + ' tecniche studiate su ' + p.total"
                 [style.grid-template-columns]="'repeat(' + p.total + ', minmax(0, 1fr))'">
              @for (s of p.segmenti; track $index) { <span [class.on]="s"></span> }
            </div>
          }
          <div class="row">
            @if (p.next; as n) {
              <span class="next">Prossima: <b>{{ n.nomeGiapponese }}</b></span>
              <a class="judo-pill" [routerLink]="['/tabs/cinture', p.grade.id, 'tecnica', n.id]">Continua <ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
            } @else {
              <span class="next">Hai studiato tutto il programma. Complimenti!</span>
            }
          </div>
        } @else if (progress.currentGradeId() && grades().length) {
          <span class="eyebrow">Programma Kyu completato</span>
          <span class="testo">Sei all'ultima cintura Kyu. Il prossimo passo è la cintura nera.</span>
        } @else {
          <span class="eyebrow">I tuoi progressi</span>
          <span class="testo">Imposta la cintura che hai per vedere quanto manca alla prossima.</span>
          <div class="row"><button type="button" class="judo-pill" (click)="apriSelezioneCintura()">Imposta cintura</button></div>
        }
      </div>

      <div class="judo-section-head"><h2>Il tuo percorso</h2></div>
      <ion-list [inset]="true" lines="inset" class="judo-group">
        @for (g of grades(); track g.id) {
          <ion-item [routerLink]="['/tabs/cinture', g.id]" [detail]="statusFor(g) !== 'earned'"
                    [class]="'belt-' + g.beltColor" [class.attuale]="statusFor(g) === 'current'">
            <span slot="start" class="belt-stripe" aria-hidden="true"></span>
            <ion-label>
              <span class="grado">{{ g.gradeLabel }}</span><span class="colore">{{ ' · ' + label(g) }}</span>
            </ion-label>
            @switch (statusFor(g)) {
              @case ('earned') {
                <span slot="end" class="stato conquistata"><ion-icon name="checkmark" aria-hidden="true"></ion-icon>Conquistata</span>
              }
              @case ('current') { <span slot="end" class="stato judo-chip">Attuale</span> }
              @default {
                @if (isNextAfterCurrent(g)) {
                  <span slot="end" class="stato perc">{{ progress.completionFor(g) }}%</span>
                } @else {
                  <span slot="end" class="stato judo-muted">Da fare</span>
                }
              }
            }
          </ion-item>
        }
      </ion-list>
    </ion-content>
  `,
  styles: [`
    .progress-card{ margin: 4px 16px 0; padding:18px; border-radius:26px; background: var(--judo-lavender);
      color: var(--judo-lavender-fg); display:flex; flex-direction:column; gap:10px; }
    .eyebrow{ font-size:13px; font-weight:600; }
    .big{ font-size:30px; font-weight:800; letter-spacing:-.8px; line-height:1.1; color: var(--ion-text-color); }
    .of{ font-size:18px; color: var(--judo-lavender-fg); }
    .testo{ font-size:15px; line-height:1.4; color: var(--ion-text-color); }
    .segments{ display:grid; gap:4px; }
    .segments span{ height:8px; border-radius:4px; background: var(--judo-velo-anello); }
    .segments span.on{ background: var(--judo-lavender-strong); }
    .row{ display:flex; align-items:center; justify-content:space-between; gap:12px; margin-top:2px; }
    .next{ font-size:14px; }
    .next b{ color: var(--ion-text-color); }
    .judo-pill ion-icon{ font-size:16px; }
    .grado{ font-size:17px; font-weight:600; }
    .colore{ font-size:17px; color: var(--judo-muted); }
    ion-item.attuale{ --background: color-mix(in srgb, var(--belt-bg) 55%, var(--ion-item-background)); }
    ion-item.attuale .grado{ font-weight:700; }
    .belt-stripe{ margin-inline-end: 14px; }
    .stato{ font-size:14px; font-weight:600; }
    .conquistata{ display:flex; align-items:center; gap:4px; color: var(--judo-green); }
    .conquistata ion-icon{ font-size:16px; }
    .perc{ color: var(--judo-purple); font-weight:700; }
    .judo-chip.stato{ height:26px; padding:0 10px; font-weight:700; }
  `]
})
export class BeltGradeListPage {
  private content = inject(ContentService);
  protected progress = inject(BeltProgressService);
  private actionSheetCtrl = inject(ActionSheetController);

  constructor() {
    addIcons({ checkmark, 'arrow-forward': arrowForward });
  }

  grades = toSignal(this.content.getBeltGrades(), { initialValue: [] as BeltGrade[] });
  private techniques = toSignal(this.content.getTechniques(), { initialValue: [] as Technique[] });

  /** Dati della card in alto: progresso verso la cintura successiva a quella attuale. */
  prossimo = computed(() => {
    this.progress.studiedTechniqueIds();
    const grade = this.progress.nextGrade(this.grades());
    if (!grade) return null;
    const { done, total } = this.progress.progressFor(grade);
    const nextId = this.progress.nextToStudy(grade);
    return {
      grade, done, total,
      segmenti: Array.from({ length: total }, (_, i) => i < done),
      next: this.techniques().find(t => t.id === nextId)
    };
  });

  label(g: BeltGrade): string {
    return CINTURA_LABEL[g.beltColor] ?? g.beltColor;
  }

  statusFor(grade: BeltGrade): 'earned' | 'current' | 'upcoming' {
    return this.progress.statusFor(grade, this.grades());
  }

  statusLabel(status: 'earned' | 'current' | 'upcoming'): string {
    return status === 'earned' ? 'Conquistata' : status === 'current' ? 'Attuale' : 'Da fare';
  }

  isNextAfterCurrent(grade: BeltGrade): boolean {
    return this.progress.nextGrade(this.grades())?.id === grade.id;
  }

  async apriSelezioneCintura(): Promise<void> {
    const sheet = await this.actionSheetCtrl.create({
      header: 'Imposta la mia cintura attuale',
      buttons: [
        ...this.grades().map(g => ({
          text: `${g.gradeLabel} — ${this.label(g)}`,
          handler: () => { this.progress.setCurrentGrade(g.id); }
        })),
        { text: 'Annulla', role: 'cancel' }
      ]
    });
    await sheet.present();
  }
}
