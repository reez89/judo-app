import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonIcon, NavController } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  heart, flame, add, remove, checkmark, calendarOutline, bodyOutline, swapHorizontal, layersOutline, trophyOutline, createOutline, search,
} from 'ionicons/icons';
import { ContentService } from '../../core/services/content.service';
import { DiarioService } from '../../core/services/diario.service';
import { BeltProgressService } from '../../core/services/belt-progress.service';
import { TIPI_ALLENAMENTO, TIPO_LABEL, TipoAllenamento } from '../../core/models/allenamento.model';
import { CINTURA_LABEL, Technique } from '../../core/models/technique.model';
import { BeltGrade } from '../../core/models/belt-grade.model';
import { daInput, durataTesto, perInputData, perInputOra } from './diario-formato';
import {
  INTENSITA, SPUNTI_NOTA, cambiaDurata, comeUltimaVolta, fineOrario, giornoRapido, spostaDaOggi, tecnicheRecenti,
} from './allenamento-form';

/** Il modulo si apre dal Diario o da Oggi: "indietro" e il salvataggio tornano lì. */
export function ritornoAllenamento(url: string): { href: string; testo: string } {
  return url.startsWith('/tabs/oggi/') ? { href: '/tabs/oggi', testo: 'Oggi' } : { href: '/tabs/diario', testo: 'Diario' };
}

type Dettaglio = 'tecniche' | 'intensita' | 'nota';

const ICONA_TIPO: Record<TipoAllenamento, string> = {
  allenamento: 'body-outline', randori: 'swap-horizontal', kata: 'layers-outline', gara: 'trophy-outline',
};

@Component({
  selector: 'app-allenamento',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonIcon],
  template: `
    <ion-header [translucent]="true"><ion-toolbar>
      <ion-buttons slot="start"><ion-back-button [defaultHref]="indietro.href" [text]="indietro.testo"></ion-back-button></ion-buttons>
      <ion-title>{{ id ? 'Allenamento' : 'Nuovo allenamento' }}</ion-title>
    </ion-toolbar></ion-header>
    <ion-content [fullscreen]="true" class="ion-padding">
      @if (id && !esistente()) {
        @if (diario.caricato()) { <p class="judo-muted">Allenamento non trovato.</p> }
      } @else {
        <section class="quando" aria-label="Quando">
          <div class="giorni" role="group" aria-label="Giorno">
            <button type="button" [attr.aria-pressed]="giorno() === 'oggi'" (click)="scegliGiorno(0)">Oggi</button>
            <button type="button" [attr.aria-pressed]="giorno() === 'ieri'" (click)="scegliGiorno(-1)">Ieri</button>
            <button type="button" [attr.aria-pressed]="giorno() === 'altro'" (click)="mostraData.set(true)">
              <ion-icon name="calendar-outline" aria-hidden="true"></ion-icon>Altro giorno</button>
          </div>
          @if (mostraData() || giorno() === 'altro') {
            <input class="campo" type="date" aria-label="Data" [value]="data()" (input)="data.set(valore($event))">
          }
          <div class="orario">
            <label><span>Dalle</span>
              <input class="ora" type="time" aria-label="Ora di inizio" [value]="ora()" (input)="ora.set(valore($event))"></label>
            @if (fine()) { <span class="fine" aria-label="Fine">→ {{ fine() }}</span> }
            <div class="passi" role="group" [attr.aria-label]="'Durata ' + durataTesto()">
              <button type="button" aria-label="Meno 15 minuti" (click)="durata.set(cambia(-1))"><ion-icon name="remove" aria-hidden="true"></ion-icon></button>
              <span>{{ durataTesto() }}</span>
              <button type="button" aria-label="Più 15 minuti" (click)="durata.set(cambia(1))"><ion-icon name="add" aria-hidden="true"></ion-icon></button>
            </div>
          </div>
          @if (suggerimento(); as s) {
            <button type="button" class="ultima" (click)="ora.set(s.ora); durata.set(s.durata)">Come l'ultima volta: {{ s.testo }}</button>
          }
        </section>

        <h2 id="h-tipo">Cosa hai fatto</h2>
        <div class="tipi" role="group" aria-labelledby="h-tipo">
          @for (t of tipi; track t) {
            <button type="button" [class]="'tipo ' + t" [attr.aria-pressed]="tipo() === t" (click)="tipo.set(t)">
              <ion-icon [name]="icona(t)" aria-hidden="true"></ion-icon>{{ label(t) }}
              @if (tipo() === t) { <span class="spunta" aria-hidden="true"><ion-icon name="checkmark"></ion-icon></span> }
            </button>
          }
        </div>

        <div class="titolo"><h2>Dettagli</h2><span>facoltativi</span></div>
        <div class="dettagli">
          <button type="button" class="riga" [attr.aria-expanded]="aperto('tecniche')" (click)="apri('tecniche')">
            <span class="ico pesca"><ion-icon name="body-outline" aria-hidden="true"></ion-icon></span>
            <span class="testi"><b>Tecniche provate</b><span>{{ riassuntoTecniche() }}</span></span>
            @if (!aperto('tecniche')) { <span class="piu" aria-hidden="true"><ion-icon name="add"></ion-icon></span> }
          </button>
          @if (aperto('tecniche')) {
            <div class="corpo">
              @for (g of gruppi(); track g.titolo) {
                <span class="sotto">{{ g.titolo }}</span>
                <div class="chips">
                  @for (t of g.tecniche; track t.id) {
                    <button type="button" [class]="'chip ' + g.tono" [attr.aria-pressed]="scelta(t.id)" (click)="alterna(t.id)">
                      @if (scelta(t.id)) { <ion-icon name="checkmark" aria-hidden="true"></ion-icon> }{{ t.nomeGiapponese }}</button>
                  }
                </div>
              }
              @if (cerca()) {
                <input class="campo" type="search" placeholder="Cerca una tecnica" aria-label="Cerca una tecnica"
                  [value]="ricerca()" (input)="ricerca.set(valore($event))">
                @if (risultati().length) {
                  <ul class="risultati">
                    @for (t of risultati(); track t.id) {
                      <li><button type="button" (click)="aggiungiTecnica(t.id)">
                        <span>{{ t.nomeGiapponese }}<span class="judo-muted"> · {{ t.nomeItaliano }}</span></span><ion-icon name="add" aria-hidden="true"></ion-icon></button></li>
                    }
                  </ul>
                }
              } @else {
                <button type="button" class="chip neutro" (click)="cerca.set(true)"><ion-icon name="search" aria-hidden="true"></ion-icon>Cerca tra tutte</button>
              }
            </div>
          }

          <button type="button" class="riga" [attr.aria-expanded]="aperto('intensita')" (click)="apri('intensita')">
            <span class="ico rosa"><ion-icon name="flame" aria-hidden="true"></ion-icon></span>
            <span class="testi"><b>Com'è andata</b><span>{{ riassuntoIntensita() }}</span></span>
            @if (!aperto('intensita')) { <span class="piu" aria-hidden="true"><ion-icon name="add"></ion-icon></span> }
          </button>
          @if (aperto('intensita')) {
            <div class="corpo intensita" role="group" aria-label="Intensità">
              @for (i of livelli; track i.valore) {
                <button type="button" [attr.aria-pressed]="intensita() === i.valore" (click)="intensita.set(intensita() === i.valore ? 0 : i.valore)">
                  <span aria-hidden="true">{{ i.emoji }}</span>{{ i.testo }}</button>
              }
            </div>
          }

          <button type="button" class="riga" [attr.aria-expanded]="aperto('nota')" (click)="apri('nota')">
            <span class="ico menta"><ion-icon name="create-outline" aria-hidden="true"></ion-icon></span>
            <span class="testi"><b>Nota</b><span>{{ nota().trim() || 'Cosa è andato bene, da ripassare…' }}</span></span>
            @if (!aperto('nota')) { <span class="piu" aria-hidden="true"><ion-icon name="add"></ion-icon></span> }
          </button>
          @if (aperto('nota')) {
            <div class="corpo">
              <div class="chips">
                @for (s of spunti; track s) {
                  <button type="button" class="chip lilla" (click)="spunto(s, notaEl)">+ {{ s }}</button>
                }
              </div>
              <textarea #notaEl id="nota" rows="4" aria-label="Nota" placeholder="Scrivi qualcosa sull'allenamento…"
                [value]="nota()" (input)="nota.set(valore($event))"></textarea>
            </div>
          }
        </div>
        @if (!id) { <p class="aiuto">Puoi registrare subito e aggiungerli più tardi dal Diario.</p> }

        @if (esistente()?.salute; as s) {
          <div class="salute">
            <h2>Dall'orologio</h2>
            <div>
              @if (s.fcMedia) { <span><ion-icon name="heart" aria-hidden="true"></ion-icon>Media {{ s.fcMedia }} bpm</span> }
              @if (s.fcMax) { <span>Max {{ s.fcMax }} bpm</span> }
              @if (s.calorie) { <span><ion-icon name="flame" aria-hidden="true"></ion-icon>{{ s.calorie }} kcal</span> }
            </div>
          </div>
        }
        @if (esistente()?.collegamento?.origine === 'esterna') { <p class="aiuto">Importato da Health Connect.</p> }

        @if (id) {
          <button type="button" class="elimina" (click)="elimina()">{{ confermaElimina() ? 'Tocca di nuovo per eliminare' : 'Elimina allenamento' }}</button>
        }
        @if (errore()) { <p class="errore" role="alert">{{ errore() }}</p> }
        <div class="spazio" aria-hidden="true"></div>

        <div slot="fixed" class="judo-fab-bar">
          <button type="button" class="judo-pill" [disabled]="!valido() || salvataggio()" (click)="salva()">{{ etichettaSalva() }}</button>
        </div>
      }
    </ion-content>
  `,
  styles: [`
    h2{ margin:22px 4px 10px; font-size:20px; font-weight:700; letter-spacing:-.3px; }
    /* :where() non aggiunge priorità: i colori dei chip e della pillola restano quelli loro */
    button:where(:not(.judo-pill)){ font-family: var(--ion-font-family); color: var(--ion-text-color); border:0; cursor:pointer; }
    .campo, textarea{ box-sizing:border-box; width:100%; min-height:44px; margin-top:10px; padding:10px 12px; border:0; border-radius:14px;
      background: var(--judo-fill); color: var(--ion-text-color); font: 400 16px var(--ion-font-family); }
    .quando{ padding:16px; border-radius:24px; background: var(--judo-lavender); color: var(--judo-lavender-fg); }
    .quando .campo{ background: var(--judo-surface); }
    .giorni{ display:flex; gap:8px; }
    .giorni button{ display:flex; align-items:center; gap:6px; height:36px; padding:0 14px; border-radius:18px; background: var(--judo-surface); font-size:15px; font-weight:600; }
    .giorni button[aria-pressed="true"]{ background: var(--judo-scelta); color: var(--judo-on-scelta); }
    .orario{ display:flex; align-items:flex-end; gap:6px; margin-top:14px; }
    .orario label{ display:flex; flex-direction:column; font-size:13px; font-weight:600; }
    .ora::-webkit-calendar-picker-indicator{ display:none; }
    .ora{ width:100px; padding:0; border:0; background:none; color: var(--ion-text-color); font: 800 30px var(--ion-font-family); letter-spacing:-.8px; }
    .fine{ margin-bottom:6px; white-space:nowrap; font-size:17px; font-weight:600; }
    .passi{ display:flex; align-items:center; gap:4px; margin-left:auto; padding:4px; border-radius:22px; background: var(--judo-surface); }
    .passi button{ width:36px; height:36px; border-radius:18px; background: var(--judo-fill); font-size:18px; display:flex; align-items:center; justify-content:center; }
    .passi span{ min-width:52px; text-align:center; font-size:15px; font-weight:800; color: var(--ion-text-color); }
    .ultima{ margin-top:10px; padding:4px 0; background:none; color: inherit; font-size:13px; text-align:left; text-decoration:underline; }
    .tipi{ display:grid; grid-template-columns:1fr 1fr; gap:10px; }
    .tipo{ position:relative; height:64px; padding:10px 14px; border-radius:20px; background: var(--judo-surface);
      display:flex; flex-direction:column; justify-content:space-between; align-items:flex-start; font-size:16px; font-weight:700; }
    .tipo ion-icon{ font-size:22px; }
    .tipo[aria-pressed="true"]{ box-shadow: inset 0 0 0 2px var(--judo-scelta); }
    .allenamento[aria-pressed="true"]{ background: var(--judo-lavender); } .randori[aria-pressed="true"]{ background: var(--judo-peach); }
    .kata[aria-pressed="true"]{ background: var(--judo-mint); } .gara[aria-pressed="true"]{ background: var(--judo-rose); }
    .spunta{ position:absolute; right:10px; top:10px; width:22px; height:22px; border-radius:11px; background: var(--judo-scelta); color: var(--judo-on-scelta);
      display:flex; align-items:center; justify-content:center; font-size:13px; }
    .titolo{ display:flex; align-items:baseline; justify-content:space-between; }
    .titolo span, .aiuto, .sotto{ font-size:13px; color: var(--judo-muted); }
    .titolo span{ margin-right:4px; font-size:15px; }
    .dettagli{ border-radius:22px; background: var(--judo-surface); overflow:hidden; }
    .riga{ width:100%; min-height:60px; padding:10px 14px; display:flex; align-items:center; gap:12px; background:none; text-align:left; }
    .riga + .riga, .corpo + .riga{ border-top:1px solid var(--judo-border); }
    .testi{ flex:1; min-width:0; display:flex; flex-direction:column; font-size:16px; }
    .testi span{ font-size:13px; color: var(--judo-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .piu{ width:30px; height:30px; border-radius:15px; background: var(--judo-fill); color: var(--judo-purple); display:flex; align-items:center; justify-content:center; }
    .corpo{ padding:0 14px 14px; }
    .sotto{ display:block; margin:4px 0 8px; font-weight:600; }
    textarea{ margin:0; resize:vertical; }
    .aiuto{ margin:10px 4px 0; }
    .elimina{ display:block; margin:28px auto 0; height:44px; background:none; color: var(--judo-red); font-size:15px; font-weight:600; }
    .errore{ color: var(--judo-red); text-align:center; }
    .spazio{ height:90px; }
    button:focus-visible, input:focus-visible, textarea:focus-visible{ outline:2px solid var(--judo-purple); outline-offset:2px; }
  `]
})
export class AllenamentoPage {
  protected diario = inject(DiarioService);
  private nav = inject(NavController);
  private content = inject(ContentService);
  private progress = inject(BeltProgressService);
  readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id');
  readonly indietro = ritornoAllenamento(inject(Router).url);
  readonly tipi = TIPI_ALLENAMENTO;
  readonly livelli = INTENSITA;
  readonly spunti = SPUNTI_NOTA;

  private tecniche = toSignal(this.content.getTechniques(), { initialValue: [] as Technique[] });
  private gradi = toSignal(this.content.getBeltGrades(), { initialValue: [] as BeltGrade[] });
  readonly esistente = computed(() => (this.id ? this.diario.voce(this.id) : undefined));

  readonly data = signal('');
  readonly ora = signal('');
  readonly durata = signal(90);
  readonly tipo = signal<TipoAllenamento>('allenamento');
  readonly intensita = signal(0);
  readonly nota = signal('');
  readonly tecnicheScelte = signal<string[]>([]);
  readonly ricerca = signal('');
  readonly cerca = signal(false);
  readonly mostraData = signal(false);
  readonly aperti = signal<readonly Dettaglio[]>([]);
  readonly errore = signal('');
  readonly salvataggio = signal(false);
  readonly confermaElimina = signal(false);

  constructor() {
    addIcons({
      heart, flame, add, remove, checkmark, 'calendar-outline': calendarOutline, 'body-outline': bodyOutline,
      'swap-horizontal': swapHorizontal, 'layers-outline': layersOutline, 'trophy-outline': trophyOutline,
      'create-outline': createOutline, search,
    });
    if (this.id) {
      // Con un link diretto il diario può arrivare dopo l'apertura: compiliamo il modulo appena c'è.
      let compilato = false;
      effect(() => {
        const v = this.esistente();
        if (!v || compilato) return;
        compilato = true;
        untracked(() => {
          const inizio = new Date(v.inizio);
          this.data.set(perInputData(inizio));
          this.ora.set(perInputOra(inizio));
          this.durata.set(v.durataMin);
          this.tipo.set(v.tipo);
          this.intensita.set(v.intensita ?? 0);
          this.nota.set(v.nota);
          this.tecnicheScelte.set([...v.tecniche]);
          // Aprendo un allenamento già registrato (anche importato) si va dritti ai dettagli.
          this.aperti.set(['tecniche', 'intensita', 'nota']);
        });
      });
    } else {
      // Di solito si registra subito dopo: proponiamo un inizio di 90 minuti fa, al quarto d'ora.
      const inizio = new Date(Date.now() - 90 * 60_000);
      inizio.setMinutes(Math.floor(inizio.getMinutes() / 15) * 15, 0, 0);
      this.data.set(perInputData(inizio));
      this.ora.set(perInputOra(inizio));
    }
  }

  readonly giorno = computed(() => giornoRapido(this.data()));
  readonly fine = computed(() => fineOrario(this.data(), this.ora(), this.durata()));
  readonly durataTesto = computed(() => durataTesto(this.durata()));
  readonly etichettaSalva = computed(() => `${this.id ? 'Salva' : 'Registra'} · ${TIPO_LABEL[this.tipo()]} ${this.durataTesto()}`);

  readonly suggerimento = computed(() => {
    if (this.id) return undefined;
    const s = comeUltimaVolta(this.diario.voci());
    return s && (s.ora !== this.ora() || s.durata !== this.durata()) ? s : undefined;
  });

  /** Programma della prossima cintura (o della prima, senza cintura impostata). */
  private programma = computed(() => {
    const gradi = this.gradi();
    const grado = this.progress.nextGrade(gradi)
      ?? (gradi.some(g => g.id === this.progress.currentGradeId()) ? undefined : [...gradi].sort((a, b) => a.order - b.order)[0]);
    return grado ? { grado, ids: this.progress.techniqueIdsFor(grado).slice(0, 8) } : undefined;
  });

  readonly gruppi = computed(() => {
    const tutte = this.tecniche();
    const trova = (ids: string[]) => ids.map(id => tutte.find(t => t.id === id)).filter((t): t is Technique => !!t);
    const prog = this.programma();
    const progIds = prog?.ids ?? [];
    const recenti = tecnicheRecenti(this.diario.voci().filter(v => v.id !== this.id), 12).filter(id => !progIds.includes(id)).slice(0, 6);
    const altre = this.tecnicheScelte().filter(id => !progIds.includes(id) && !recenti.includes(id));
    return [
      { titolo: 'Scelte da te', tono: 'lilla', tecniche: trova(altre) },
      { titolo: prog ? `Del tuo programma · cintura ${CINTURA_LABEL[prog.grado.beltColor].toLowerCase()}` : '', tono: 'pesca', tecniche: trova(progIds) },
      { titolo: 'Provate di recente', tono: 'menta', tecniche: trova(recenti) },
    ].filter(g => g.tecniche.length);
  });

  readonly riassuntoTecniche = computed(() => {
    const scelte = this.tecnicheScelte().map(id => this.tecniche().find(t => t.id === id)?.nomeGiapponese).filter(Boolean);
    if (scelte.length) return scelte.join(', ');
    const suggerite = this.gruppi().reduce<Technique[]>((acc, g) => acc.concat(g.tecniche), []).slice(0, 3).map(t => t.nomeGiapponese);
    return suggerite.length ? `Suggerite: ${suggerite.join(', ')}…` : "Scegli dall'elenco";
  });

  readonly riassuntoIntensita = computed(() =>
    INTENSITA.find(i => i.valore === this.intensita())?.testo ?? 'Facile, Buono, Intenso, Al limite');

  readonly risultati = computed(() => {
    const q = this.ricerca().trim().toLowerCase();
    if (!q) return [];
    const scelte = this.tecnicheScelte();
    return this.tecniche()
      .filter(t => !scelte.includes(t.id) && (t.nomeGiapponese.toLowerCase().includes(q) || t.nomeItaliano.toLowerCase().includes(q)))
      .slice(0, 6);
  });

  readonly valido = computed(() => !!daInput(this.data(), this.ora()) && this.durata() >= 1 && this.durata() <= 600);

  label(t: TipoAllenamento): string { return TIPO_LABEL[t]; }
  icona(t: TipoAllenamento): string { return ICONA_TIPO[t]; }
  valore(e: Event): string { return (e.target as HTMLInputElement).value; }
  cambia(verso: 1 | -1): number { return cambiaDurata(this.durata(), verso); }

  scegliGiorno(giorni: number): void {
    this.data.set(spostaDaOggi(giorni));
    this.mostraData.set(false);
  }

  aperto(d: Dettaglio): boolean { return this.aperti().includes(d); }

  apri(d: Dettaglio): void {
    this.aperti.update(l => (l.includes(d) ? l.filter(x => x !== d) : [...l, d]));
  }

  scelta(id: string): boolean { return this.tecnicheScelte().includes(id); }

  alterna(id: string): void {
    if (this.scelta(id)) this.togli(id);
    else this.tecnicheScelte.update(l => [...l, id]);
  }

  aggiungiTecnica(id: string): void {
    if (!this.scelta(id)) this.tecnicheScelte.update(l => [...l, id]);
    this.ricerca.set('');
  }

  togli(id: string): void {
    this.tecnicheScelte.update(l => l.filter(x => x !== id));
  }

  /** Aggiunge un titoletto alla nota e porta lì il cursore. */
  spunto(titolo: string, campo?: HTMLTextAreaElement): void {
    const attuale = this.nota().replace(/\s+$/, '');
    this.nota.set(`${attuale ? attuale + '\n' : ''}${titolo}: `);
    if (campo) {
      campo.value = this.nota();
      campo.focus();
      campo.setSelectionRange(campo.value.length, campo.value.length);
    }
  }

  async salva(): Promise<void> {
    const inizio = daInput(this.data(), this.ora());
    if (!inizio || !this.valido()) return;
    this.salvataggio.set(true);
    this.errore.set('');
    const dati = {
      inizio, durataMin: this.durata(), tipo: this.tipo(), nota: this.nota(), tecniche: this.tecnicheScelte(),
      intensita: this.intensita() || undefined,
    };
    const ok = this.id ? await this.diario.modifica(this.id, dati) : !!(await this.diario.aggiungi(dati));
    this.salvataggio.set(false);
    if (ok) await this.nav.navigateBack(this.indietro.href);
    else this.errore.set('Non sono riuscito a salvare. Riprova.');
  }

  async elimina(): Promise<void> {
    if (!this.id) return;
    if (!this.confermaElimina()) {
      this.confermaElimina.set(true);
      return;
    }
    if (await this.diario.elimina(this.id)) await this.nav.navigateBack(this.indietro.href);
    else this.errore.set('Non sono riuscito a eliminarlo. Riprova.');
  }
}
