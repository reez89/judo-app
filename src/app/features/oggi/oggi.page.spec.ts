import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { ActionSheetController } from '@ionic/angular/standalone';
import { OggiPage } from './oggi.page';
import { ThemeService } from '../../core/services/theme.service';
import { ContentService } from '../../core/services/content.service';
import { StorageService } from '../../core/services/storage.service';
import { BeltProgressService } from '../../core/services/belt-progress.service';
import { DiarioService } from '../../core/services/diario.service';
import { BeltGrade } from '../../core/models/belt-grade.model';
import { Technique } from '../../core/models/technique.model';

class FakeStorage {
  store = new Map<string, string>();
  async get(key: string) { return this.store.get(key) ?? null; }
  async set(key: string, value: string) { this.store.set(key, value); }
}

const tecnica = (id: string, cintura: Technique['cintura']): Technique => ({
  id, nomeGiapponese: id.toUpperCase(), nomeItaliano: 'it-' + id, categoria: 'nage-waza', cintura,
  descrizione: '', passaggi: [], tags: [],
  media: [{ tipo: 'video', src: 'x.mp4', didascalia: '内股 / ' + id }]
});
const TECHNIQUES = [tecnica('g1', 'gialla'), tecnica('a1', 'arancione'), tecnica('a2', 'arancione')];
const GRADES: BeltGrade[] = [
  { id: 'kyu-5', order: 2, gradeLabel: '5° Kyu', beltColor: 'gialla', disclaimer: '', sources: [], sections: [{ id: 's', title: 'G', techniqueIds: ['g1'] }] },
  { id: 'kyu-4', order: 3, gradeLabel: '4° Kyu', beltColor: 'arancione', disclaimer: '', sources: [], sections: [{ id: 's', title: 'A', techniqueIds: ['a1', 'a2'] }] }
];

describe('OggiPage', () => {
  let fixture: ComponentFixture<OggiPage>;
  let progress: BeltProgressService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [OggiPage],
      providers: [
        provideRouter([]),
        { provide: StorageService, useClass: FakeStorage },
        { provide: ContentService, useValue: { getTechniques: () => of(TECHNIQUES), getBeltGrades: () => of(GRADES) } }
      ]
    });
    progress = TestBed.inject(BeltProgressService);
  });

  const crea = () => {
    fixture = TestBed.createComponent(OggiPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('la tecnica del giorno viene dalla prossima cintura e apre la scheda dentro Oggi', async () => {
    await progress.setCurrentGrade('kyu-5');
    const el = crea();
    const card = el.querySelector('a.giorno') as HTMLAnchorElement;
    const id = fixture.componentInstance.delGiorno()!.id;
    expect(['a1', 'a2']).toContain(id);
    expect(card.getAttribute('href')).toBe('/tabs/oggi/' + id);
    expect(card.querySelector('.kanji')!.textContent).toBe('内股');
  });

  it('il pulsante del tema apre la scelta Automatico / Chiaro / Scuro e la applica', async () => {
    const present = jasmine.createSpy('present').and.resolveTo();
    const create = spyOn(TestBed.inject(ActionSheetController), 'create')
      .and.resolveTo({ present } as unknown as HTMLIonActionSheetElement);
    const theme = TestBed.inject(ThemeService);
    spyOn(theme, 'imposta').and.resolveTo();
    const el = crea();
    const btn = el.querySelector('button.tema') as HTMLButtonElement;
    expect(btn.getAttribute('aria-label')).toBe('Tema: Automatico');
    btn.click();
    await fixture.whenStable();
    const opzioni = create.calls.mostRecent().args[0]!;
    const bottoni = opzioni.buttons as { text: string; icon?: string; handler?: () => void }[];
    expect(opzioni.header).toBe('Tema');
    expect(bottoni.map(b => b.text)).toEqual(['Automatico', 'Chiaro', 'Scuro', 'Annulla']);
    expect(bottoni[0].icon).toBe('checkmark');
    expect(present).toHaveBeenCalled();
    bottoni[2].handler!();
    expect(theme.imposta).toHaveBeenCalledWith('scuro');
  });

  it('la card del progresso mostra la prossima tecnica da studiare', async () => {
    await progress.setCurrentGrade('kyu-5');
    await progress.toggleStudied('a1');
    const el = crea();
    const card = el.querySelector('.progresso') as HTMLElement;
    expect(card.textContent).toContain('Verso la cintura arancione');
    expect(card.textContent).toContain('Prossima: A2');
    expect(card.querySelector('[role="img"]')!.getAttribute('aria-label')).toBe('1 tecniche studiate su 2');
  });

  it('la card del diario invita a registrare, poi mostra l\'ultimo allenamento', async () => {
    let el = crea();
    expect(el.querySelector('.diario')!.textContent).toContain('Annota il tuo allenamento');
    expect(el.querySelector('.diario .vai')!.getAttribute('href')).toBe('/tabs/oggi/allenamento');

    const id = await TestBed.inject(DiarioService).aggiungi({
      inizio: new Date('2026-12-09T19:00').toISOString(), durataMin: 90, tipo: 'randori', nota: 'Uchi-mata in randori', tecniche: [],
    });
    fixture.detectChanges();
    el = fixture.nativeElement;
    const card = el.querySelector('.diario')!;
    expect(card.textContent).toContain('Ultimo allenamento');
    expect(card.textContent).toContain('Randori · 1 h 30');
    expect(card.textContent).toContain('Uchi-mata in randori');
    expect(card.querySelector('.corpo')!.getAttribute('href')).toBe('/tabs/diario/' + id);
  });

  it('senza cintura impostata invita a sceglierla', () => {
    const el = crea();
    const card = el.querySelector('a.progresso.imposta') as HTMLAnchorElement;
    expect(card.textContent).toContain('Imposta la tua cintura');
    expect(card.getAttribute('href')).toBe('/tabs/cinture');
  });

  it('Ripasso è disattivato senza tecniche studiate e apre una studiata quando ci sono', async () => {
    let el = crea();
    expect((el.querySelector('button.ripasso') as HTMLButtonElement).disabled).toBeTrue();

    await progress.toggleStudied('g1');
    fixture.detectChanges();
    el = fixture.nativeElement;
    expect((el.querySelector('button.ripasso') as HTMLButtonElement).disabled).toBeFalse();
    const nav = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    fixture.componentInstance.ripasso(() => 0.5);
    expect(nav).toHaveBeenCalledWith(['/tabs/oggi', 'g1']);
  });
});
