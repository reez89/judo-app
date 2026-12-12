import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton, IonIcon, IonList, IonItem, IonLabel
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { add, pulse, heart, flame, close, journalOutline } from 'ionicons/icons';
import { ContentService } from '../../core/services/content.service';
import { DiarioService, Proposta } from '../../core/services/diario.service';
import { SaluteService } from '../../core/services/salute.service';
import { raggruppaPerMese, riepilogoMese } from '../../core/services/diario-calcoli';
import { Allenamento, TIPO_LABEL } from '../../core/models/allenamento.model';
import { Technique } from '../../core/models/technique.model';
import { durataTesto, giornoBreve, nomeMese, orario } from './diario-formato';

@Component({
  selector: 'app-diario',
  standalone: true,
  imports: [RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton, IonIcon, IonList, IonItem, IonLabel],
  template: `
    <ion-header [translucent]="true"><ion-toolbar>
      <ion-title>Diario</ion-title>
      <ion-buttons slot="end">
        <ion-button routerLink="/tabs/diario/nuovo" aria-label="Registra allenamento"><ion-icon slot="icon-only" name="add" aria-hidden="true"></ion-icon></ion-button>
      </ion-buttons>
    </ion-toolbar></ion-header>
    <ion-content [fullscreen]="true">
      <ion-header collapse="condense"><ion-toolbar><ion-title size="large">Diario</ion-title></ion-toolbar></ion-header>

      @if (cardSalute()) {
        <section class="salute" aria-labelledby="titolo-salute">
          <span class="logo" aria-hidden="true"><ion-icon name="pulse"></ion-icon></span>
          <h2 id="titolo-salute">{{ salute.stato() === 'da-installare' ? 'Installa Health Connect' : 'Collega Health Connect' }}</h2>
          <p>Gli allenamenti che registri compaiono anche nelle app salute del telefono, e dall'orologio importiamo le sessioni con frequenza cardiaca e calorie.</p>
          <div class="azioni">
            <button type="button" class="judo-pill" (click)="collega()">{{ salute.stato() === 'da-installare' ? 'Installa' : 'Collega' }}</button>
            <button type="button" class="judo-testo" (click)="salute.nonOra()">Non ora</button>
            <a class="judo-testo privacy" routerLink="/privacy">Privacy</a>
          </div>
        </section>
      }

      @if (diario.proposte().length > 0) {
        <div class="judo-section-head"><h2>Da Health Connect</h2><span class="count">{{ diario.proposte().length }}</span></div>
        @for (p of diario.proposte(); track p.sessione.id) {
          <div class="proposta">
            <span class="quando">{{ giorno(p.sessione.inizio) }} · {{ ora(p.sessione.inizio) }}–{{ ora(p.sessione.fine) }}</span>
            <span class="titolo">{{ p.sessione.titolo || (p.sessione.tipo === 'arti-marziali' ? 'Arti marziali' : 'Allenamento') }}</span>
            @if (p.unisciCon) { <span class="unisci">Coincide con il tuo allenamento: aggiungo frequenza e calorie, la nota resta.</span> }
            <div class="azioni">
              <button type="button" class="judo-pill" (click)="importa(p)">{{ p.unisciCon ? 'Unisci' : 'Aggiungi' }}</button>
              <button type="button" class="judo-testo" (click)="diario.ignora(p)">Ignora</button>
            </div>
          </div>
        }
      }

      @if (filtro(); as f) {
        <div class="filtro">
          <span>Allenamenti con <strong>{{ nomeTecnica(f) }}</strong></span>
          <a routerLink="/tabs/diario" [replaceUrl]="true" aria-label="Mostra tutti gli allenamenti"><ion-icon name="close" aria-hidden="true"></ion-icon></a>
        </div>
      } @else if (riepilogo(); as r) {
        <div class="riepilogo">
          <span class="mese">Questo mese</span>
          <div class="numeri">
            <span><strong>{{ r.allenamenti }}</strong> {{ r.allenamenti === 1 ? 'allenamento' : 'allenamenti' }}</span>
            <span><strong>{{ durata(r.minuti) }}</strong> sul tatami</span>
          </div>
          @if (r.tecnicheTop.length) {
            <div class="top">@for (x of r.tecnicheTop; track x.id) { <span class="judo-chip">{{ nomeTecnica(x.id) }} · {{ x.volte }}</span> }</div>
          }
        </div>
      }

      @if (diario.voci().length === 0) {
        <div class="vuoto">
          <span class="icona" aria-hidden="true"><ion-icon name="journal-outline"></ion-icon></span>
          <h2>Nessun allenamento</h2>
          <p>Annota cosa hai fatto sul tatami: le tecniche provate, com'è andata, cosa ripassare.</p>
          <a class="judo-pill" routerLink="/tabs/diario/nuovo">Registra il primo allenamento</a>
        </div>
      }

      @for (g of gruppi(); track g.chiave) {
        <div class="judo-section-head"><h2>{{ mese(g.anno, g.mese) }}</h2><span class="count">{{ g.voci.length }}</span></div>
        <ion-list [inset]="true" lines="inset" class="judo-group">
          @for (v of g.voci; track v.id) {
            <ion-item [routerLink]="['/tabs/diario', v.id]" detail>
              <div slot="start" [class]="'data tipo-' + v.tipo" aria-hidden="true"><span>{{ giornoNum(v) }}</span>{{ giornoSett(v) }}</div>
              <ion-label>
                <h2>{{ tipo(v) }} · {{ durata(v.durataMin) }}</h2>
                <p>{{ riassunto(v) }}</p>
                @if (v.salute?.fcMedia || v.salute?.calorie) {
                  <p class="salute-dati">
                    @if (v.salute?.fcMedia) { <span><ion-icon name="heart" aria-hidden="true"></ion-icon>{{ v.salute?.fcMedia }} bpm</span> }
                    @if (v.salute?.calorie) { <span><ion-icon name="flame" aria-hidden="true"></ion-icon>{{ v.salute?.calorie }} kcal</span> }
                  </p>
                }
              </ion-label>
            </ion-item>
          }
        </ion-list>
      }

      @if (rigaSalute(); as testo) {
        <p class="riga-salute">
          Health Connect: {{ testo }}
          @if (salute.stato() !== 'collegata') { · <button type="button" class="judo-testo" (click)="collega()">Collega</button> }
          · <a class="judo-testo" routerLink="/privacy">Privacy</a>
        </p>
      }
    </ion-content>
  `,
  styles: [`
    .salute, .proposta, .riepilogo, .vuoto, .filtro{ margin:12px 16px 0; padding:16px; border-radius:22px; }
    .salute{ background: var(--judo-rose); }
    .logo{ display:inline-flex; width:40px; height:40px; border-radius:20px; align-items:center; justify-content:center;
      background: var(--judo-surface); color: var(--judo-red); font-size:22px; }
    .salute h2, .vuoto h2{ margin:10px 0 4px; font-size:18px; font-weight:700; }
    .salute p, .vuoto p{ margin:0; font-size:14px; line-height:1.4; color: var(--judo-muted); }
    .azioni{ display:flex; align-items:center; gap:4px; margin-top:12px; }
    .privacy{ margin-left:auto; }
    .proposta{ background: var(--judo-surface); display:flex; flex-direction:column; gap:2px; }
    .quando{ font-size:13px; color: var(--judo-muted); font-weight:600; }
    .titolo{ font-size:17px; font-weight:700; }
    .unisci{ font-size:13px; color: var(--judo-lavender-fg); }
    .riepilogo{ background: var(--judo-lavender); color: var(--judo-lavender-fg); }
    .mese{ font-size:13px; font-weight:600; text-transform:uppercase; letter-spacing:.4px; }
    .numeri{ display:flex; gap:18px; margin-top:4px; font-size:15px; color: var(--ion-text-color); }
    .numeri strong{ font-size:24px; font-weight:800; }
    .top{ display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; }
    .top .judo-chip{ background: var(--judo-surface); }
    .filtro{ display:flex; align-items:center; gap:8px; background: var(--judo-lavender); color: var(--judo-lavender-fg); padding:10px 10px 10px 16px; }
    .filtro span{ flex:1; }
    .filtro a{ display:flex; width:32px; height:32px; border-radius:16px; align-items:center; justify-content:center;
      background: var(--judo-surface); color: var(--ion-text-color); font-size:18px; }
    .vuoto{ background: var(--judo-surface); text-align:center; padding:28px 20px; }
    .vuoto .judo-pill{ margin-top:16px; }
    .icona{ display:inline-flex; width:56px; height:56px; border-radius:28px; align-items:center; justify-content:center;
      background: var(--judo-lavender); color: var(--judo-lavender-fg); font-size:28px; }
    .data{ width:44px; height:44px; border-radius:14px; display:flex; flex-direction:column; align-items:center; justify-content:center;
      font-size:11px; font-weight:600; text-transform:uppercase; background: var(--judo-lavender); color: var(--judo-lavender-fg); }
    .data span{ font-size:17px; font-weight:800; line-height:1; }
    .tipo-randori{ background: var(--judo-peach); color: var(--judo-peach-fg); }
    .tipo-kata{ background: var(--judo-mint); color: var(--judo-mint-fg); }
    .tipo-gara{ background: var(--judo-rose); color: var(--judo-red); }
    .salute-dati{ display:flex; gap:12px; margin-top:3px !important; }
    .salute-dati span{ display:inline-flex; align-items:center; gap:3px; }
    .salute-dati ion-icon{ color: var(--judo-red); }
    .riga-salute{ margin:20px 20px 0; font-size:13px; color: var(--judo-muted); text-align:center; }
  `]
})
export class DiarioPage {
  protected diario = inject(DiarioService);
  protected salute = inject(SaluteService);
  private content = inject(ContentService);

  private tecniche = toSignal(this.content.getTechniques(), { initialValue: [] as Technique[] });
  readonly filtro = toSignal(inject(ActivatedRoute).queryParamMap.pipe(map(p => p.get('tecnica'))), { initialValue: null });

  constructor() {
    addIcons({ add, pulse, heart, flame, close, 'journal-outline': journalOutline });
  }

  /** Il Diario controlla lo stato di Health Connect e cerca le sessioni nuove ogni volta che si apre. */
  async ionViewWillEnter(): Promise<void> {
    await this.salute.aggiorna();
    await Promise.all([this.diario.invia(), this.diario.cercaProposte()]);
  }

  readonly cardSalute = computed(() =>
    !this.salute.rimandata() && (this.salute.stato() === 'da-collegare' || this.salute.stato() === 'da-installare'));

  readonly rigaSalute = computed(() => {
    const stato = this.salute.stato();
    if (stato === 'collegata') return 'collegato';
    if (this.salute.rimandata() && (stato === 'da-collegare' || stato === 'da-installare')) return 'non collegato';
    return null;
  });

  readonly gruppi = computed(() => {
    const f = this.filtro();
    return raggruppaPerMese(f ? this.diario.voci().filter(v => v.tecniche.includes(f)) : this.diario.voci());
  });

  readonly riepilogo = computed(() => {
    if (this.diario.voci().length === 0) return null;
    const oggi = new Date();
    return riepilogoMese(this.diario.voci(), oggi.getFullYear(), oggi.getMonth());
  });

  async collega(): Promise<void> {
    await this.salute.collega();
    await Promise.all([this.diario.invia(), this.diario.cercaProposte()]);
  }

  importa(p: Proposta): Promise<boolean> {
    return this.diario.importa(p);
  }

  nomeTecnica(id: string): string {
    return this.tecniche().find(t => t.id === id)?.nomeGiapponese ?? id;
  }

  riassunto(v: Allenamento): string {
    if (v.nota) return v.nota;
    if (v.tecniche.length) return v.tecniche.map(id => this.nomeTecnica(id)).join(', ');
    return `Alle ${orario(v.inizio)}`;
  }

  tipo(v: Allenamento): string { return TIPO_LABEL[v.tipo]; }
  durata(min: number): string { return durataTesto(min); }
  mese(anno: number, mese: number): string { return nomeMese(anno, mese); }
  giorno(ms: number): string { return giornoBreve(ms); }
  ora(ms: number): string { return orario(ms); }
  giornoNum(v: Allenamento): number { return new Date(v.inizio).getDate(); }
  giornoSett(v: Allenamento): string {
    return new Intl.DateTimeFormat('it-IT', { weekday: 'short' }).format(new Date(v.inizio)).replace('.', '');
  }
}
