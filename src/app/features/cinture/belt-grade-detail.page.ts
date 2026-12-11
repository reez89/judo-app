import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton,
  IonSegment, IonSegmentButton, IonLabel, IonList, IonItem, IonIcon
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { checkmarkCircle, checkmarkCircleOutline } from 'ionicons/icons';
import { ContentService } from '../../core/services/content.service';
import { BeltProgressService } from '../../core/services/belt-progress.service';
import { Technique } from '../../core/models/technique.model';

const SEZIONI_SICUREZZA = ['Shime-waza', 'Kansetsu-waza'];

interface ResolvedSection {
  id: string;
  title: string;
  techniques: Technique[];
  items?: string[];
}

@Component({
  selector: 'app-belt-grade-detail',
  standalone: true,
  imports: [
    RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton,
    IonSegment, IonSegmentButton, IonLabel, IonList, IonItem, IonIcon
  ],
  template: `
    <ion-header [translucent]="true"><ion-toolbar>
      <ion-buttons slot="start"><ion-back-button defaultHref="/tabs/cinture" text="Cinture"></ion-back-button></ion-buttons>
      <ion-title>{{ grade()?.gradeLabel }}</ion-title>
    </ion-toolbar></ion-header>
    <ion-content [fullscreen]="true">
      @if (grade(); as g) {
        <div [class]="'testa belt-' + g.beltColor">
          <span class="belt-stripe big" aria-hidden="true"></span>
          <h1>{{ g.gradeLabel }}</h1>
          <p class="sottotitolo">Cintura {{ g.beltColor }} · {{ progress.completionFor(g) }}% studiato</p>
        </div>

        <ion-segment class="segment" [value]="tab()" (ionChange)="setTab($any($event).detail.value)">
          <ion-segment-button value="panoramica"><ion-label>Panoramica</ion-label></ion-segment-button>
          <ion-segment-button value="tecniche"><ion-label>Tecniche</ion-label></ion-segment-button>
          <ion-segment-button value="fonti"><ion-label>Fonti</ion-label></ion-segment-button>
        </ion-segment>

        @if (tab() === 'panoramica') {
          <div class="judo-card card">
            <h2 class="card-title">Programma consigliato</h2>
            <p class="disclaimer">{{ g.disclaimer }}</p>
          </div>
        }

        @if (tab() === 'tecniche') {
          @for (s of resolvedSections(); track s.id) {
            <div class="judo-section-head"><h3>{{ s.title }}</h3></div>
            @if (isSicurezzaSection(s.title)) {
              <p class="sicurezza">Da insegnare ed eseguire solo sotto la supervisione di un tecnico qualificato.</p>
            }
            @if (s.techniques.length > 0) {
              <ion-list [inset]="true" lines="inset" class="judo-group">
                @for (t of s.techniques; track t.id) {
                  <ion-item [routerLink]="['/tabs/cinture', g.id, 'tecnica', t.id]" detail>
                    <ion-label>{{ t.nomeGiapponese }}</ion-label>
                    <button
                      type="button"
                      class="studiata-toggle"
                      slot="end"
                      [attr.aria-label]="(progress.isStudied(t.id) ? 'Segna ' + t.nomeGiapponese + ' come non studiata' : 'Segna ' + t.nomeGiapponese + ' come studiata')"
                      [attr.aria-pressed]="progress.isStudied(t.id) ? 'true' : 'false'"
                      (click)="toggleStudiata($event, t.id)">
                      <ion-icon aria-hidden="true" [name]="progress.isStudied(t.id) ? 'checkmark-circle' : 'checkmark-circle-outline'"></ion-icon>
                    </button>
                  </ion-item>
                }
              </ion-list>
            }
            @if (s.items) {
              <ul class="judo-card items">@for (i of s.items; track i) { <li>{{ i }}</li> }</ul>
            }
          }
        }

        @if (tab() === 'fonti') {
          <ion-list [inset]="true" lines="inset" class="judo-group fonti">
            @for (src of g.sources; track src.url) {
              <ion-item [href]="src.url" target="_blank" rel="noopener noreferrer" detail><ion-label>{{ src.title }}</ion-label></ion-item>
            }
          </ion-list>
        }
      } @else {
        <p class="judo-muted ion-padding">Grado non trovato.</p>
      }
    </ion-content>
  `,
  styles: [`
    .testa{ padding: 16px 20px 4px; }
    .belt-stripe.big{ width:56px; height:16px; border-radius:8px; }
    h1{ margin:12px 0 2px; font-size:30px; font-weight:800; letter-spacing:-.6px; }
    .sottotitolo{ margin:0; font-size:16px; color: var(--judo-muted); }
    .segment{ margin: 14px 16px 0; width:auto; }
    .card{ margin: 16px 16px 0; }
    .card-title{ margin:0 0 6px; font-size:17px; font-weight:700; }
    .disclaimer{ margin:0; color: var(--judo-muted); line-height:1.45; }
    .judo-section-head h3{ margin:0; font-size:18px; font-weight:700; letter-spacing:-.2px; }
    .sicurezza{ margin: 0 16px 8px; padding: 12px 14px; border-radius:16px; font-size:14px; font-weight:600;
      background: var(--judo-peach); color: var(--judo-peach-fg); }
    .items{ margin: 0 16px; padding: 14px 16px 14px 34px; line-height:1.6; font-size:15px; }
    .fonti{ margin-top:16px; }
    .studiata-toggle{
      background:none; border:none; appearance:none; -webkit-appearance:none;
      display:flex; align-items:center; justify-content:center;
      min-width:2.75rem; min-height:2.75rem; padding:0; margin:0;
      color: var(--judo-green); font-size:1.5rem;
    }
    .studiata-toggle:focus-visible{ outline:2px solid var(--judo-purple); outline-offset:2px; }
  `]
})
export class BeltGradeDetailPage {
  private route = inject(ActivatedRoute);
  private content = inject(ContentService);
  protected progress = inject(BeltProgressService);
  private id = this.route.snapshot.paramMap.get('id') ?? '';

  constructor() {
    addIcons({ 'checkmark-circle': checkmarkCircle, 'checkmark-circle-outline': checkmarkCircleOutline });
  }

  private allTechniques = toSignal(this.content.getTechniques(), { initialValue: [] as Technique[] });
  grade = toSignal(this.content.getBeltGrade(this.id), { initialValue: undefined });

  tab = signal<'panoramica' | 'tecniche' | 'fonti'>('panoramica');
  setTab(t: 'panoramica' | 'tecniche' | 'fonti') { this.tab.set(t); }

  resolvedSections = computed<ResolvedSection[]>(() => {
    const g = this.grade();
    if (!g) return [];
    const techniquesById = new Map(this.allTechniques().map(t => [t.id, t]));
    return g.sections.map(s => ({
      id: s.id,
      title: s.title,
      techniques: (s.techniqueIds ?? []).map(id => techniquesById.get(id)).filter((t): t is Technique => !!t),
      items: s.items
    }));
  });

  isSicurezzaSection(title: string): boolean {
    return SEZIONI_SICUREZZA.includes(title);
  }

  toggleStudiata(event: Event, techniqueId: string): void {
    event.stopPropagation();
    event.preventDefault();
    this.progress.toggleStudied(techniqueId);
  }
}
