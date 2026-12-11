import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonSearchbar,
  IonList, IonItem, IonLabel, IonIcon
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { checkmarkCircle } from 'ionicons/icons';
import { ContentService } from '../../core/services/content.service';
import { BeltProgressService } from '../../core/services/belt-progress.service';
import { filterTechniques } from '../../core/services/technique-filter';
import { CINTURE, CINTURA_LABEL, Categoria, Cintura, Technique } from '../../core/models/technique.model';

export interface SezioneCintura {
  cintura: Cintura;
  label: string;
  tecniche: Technique[];
  studiate: number;
}

/** Raggruppa le tecniche per cintura, nell'ordine dei gradi; omette le cinture vuote. */
export function raggruppaPerCintura(list: Technique[], isStudied: (id: string) => boolean): SezioneCintura[] {
  return CINTURE
    .map(cintura => {
      const tecniche = list.filter(t => t.cintura === cintura);
      return {
        cintura,
        label: CINTURA_LABEL[cintura],
        tecniche,
        studiate: tecniche.filter(t => isStudied(t.id)).length
      };
    })
    .filter(s => s.tecniche.length > 0);
}

@Component({
  selector: 'app-tecniche-list',
  standalone: true,
  imports: [
    RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonSearchbar,
    IonList, IonItem, IonLabel, IonIcon
  ],
  template: `
    <ion-header [translucent]="true"><ion-toolbar><ion-title>Tecniche</ion-title></ion-toolbar></ion-header>
    <ion-content [fullscreen]="true">
      <ion-header collapse="condense"><ion-toolbar><ion-title size="large">Tecniche</ion-title></ion-toolbar></ion-header>

      <ion-searchbar class="judo-searchbar" [placeholder]="'Cerca tra ' + all().length + ' tecniche'" (ionInput)="setQuery($any($event).target.value)"></ion-searchbar>

      <div class="judo-segmented" role="group" aria-label="Filtra per categoria">
        <button type="button" [attr.aria-pressed]="!categoria() ? 'true' : 'false'" (click)="setCategoria(null)">Tutte</button>
        <button type="button" [attr.aria-pressed]="categoria()==='nage-waza' ? 'true' : 'false'" (click)="setCategoria('nage-waza')">Nage-waza</button>
        <button type="button" [attr.aria-pressed]="categoria()==='katame-waza' ? 'true' : 'false'" (click)="setCategoria('katame-waza')">Katame-waza</button>
      </div>

      @for (s of sezioni(); track s.cintura) {
        <section [class]="'belt-' + s.cintura" [attr.aria-label]="'Cintura ' + s.label">
          <div class="judo-section-head">
            <span class="belt-stripe" aria-hidden="true"></span>
            <h2>Cintura {{ s.label.toLowerCase() }}</h2>
            <span class="count">{{ s.studiate }} di {{ s.tecniche.length }}</span>
          </div>
          <ion-list [inset]="true" lines="inset" class="judo-group">
            @for (t of s.tecniche; track t.id) {
              <ion-item [routerLink]="['/tabs/tecniche', t.id]" [detail]="!progress.isStudied(t.id)">
                <div slot="start" class="judo-tile" aria-hidden="true">{{ t.categoria === 'nage-waza' ? '投' : '固' }}</div>
                <ion-label>
                  <h2>{{ t.nomeGiapponese }}</h2>
                  <p>{{ t.nomeItaliano }}</p>
                </ion-label>
                @if (progress.isStudied(t.id)) {
                  <ion-icon slot="end" name="checkmark-circle" class="studiata" aria-label="Studiata" role="img"></ion-icon>
                }
              </ion-item>
            }
          </ion-list>
        </section>
      } @empty {
        <p class="vuoto judo-muted">Nessuna tecnica trovata.</p>
      }
    </ion-content>
  `,
  styles: [`
    .judo-segmented{ margin-bottom: 4px; }
    ion-icon.studiata{ color: var(--judo-green); font-size: 24px; }
    .vuoto{ text-align:center; margin-top: 40px; }
  `]
})
export class TecnicheListPage {
  private content = inject(ContentService);
  protected progress = inject(BeltProgressService);
  protected all = toSignal(this.content.getTechniques(), { initialValue: [] as Technique[] });

  constructor() {
    addIcons({ 'checkmark-circle': checkmarkCircle });
  }

  private query = signal('');
  categoria = signal<Categoria | null>(null);

  risultati = computed(() => filterTechniques(this.all(), {
    query: this.query(), categoria: this.categoria()
  }));

  sezioni = computed(() => {
    this.progress.studiedTechniqueIds(); // ricalcola i conteggi quando cambiano le studiate
    return raggruppaPerCintura(this.risultati(), id => this.progress.isStudied(id));
  });

  setQuery(v: string) { this.query.set(v ?? ''); }
  setCategoria(c: Categoria | null) { this.categoria.set(c); }
}
