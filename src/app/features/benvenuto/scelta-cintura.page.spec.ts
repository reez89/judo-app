import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavController } from '@ionic/angular/standalone';
import { of } from 'rxjs';
import { SceltaCinturaPage } from './scelta-cintura.page';
import { ContentService } from '../../core/services/content.service';
import { StorageService } from '../../core/services/storage.service';
import { BeltProgressService } from '../../core/services/belt-progress.service';
import { BeltGrade } from '../../core/models/belt-grade.model';

class FakeStorage {
  store = new Map<string, string>();
  async get(key: string) { return this.store.get(key) ?? null; }
  async set(key: string, value: string) { this.store.set(key, value); }
}

const grado = (id: string, order: number, beltColor: BeltGrade['beltColor'], gradeLabel: string): BeltGrade =>
  ({ id, order, beltColor, gradeLabel, disclaimer: '', sections: [], sources: [] });
const GRADES = [grado('kyu-6', 1, 'bianca', '6° Kyu'), grado('kyu-5', 2, 'gialla', '5° Kyu'), grado('kyu-4', 3, 'arancione', '4° Kyu')];

describe('SceltaCinturaPage', () => {
  let fixture: ComponentFixture<SceltaCinturaPage>;
  let storage: FakeStorage;
  let nav: jasmine.SpyObj<NavController>;

  beforeEach(() => {
    storage = new FakeStorage();
    nav = jasmine.createSpyObj<NavController>('NavController', ['navigateRoot']);
    nav.navigateRoot.and.resolveTo(true);
    TestBed.configureTestingModule({
      imports: [SceltaCinturaPage],
      providers: [
        provideRouter([]),
        { provide: StorageService, useValue: storage },
        { provide: ContentService, useValue: { getBeltGrades: () => of(GRADES) } },
        { provide: NavController, useValue: nav }
      ]
    });
    fixture = TestBed.createComponent(SceltaCinturaPage);
    fixture.detectChanges();
  });

  const cinture = () => Array.from(fixture.nativeElement.querySelectorAll('button[role="radio"]')) as HTMLButtonElement[];
  const conferma = () => fixture.nativeElement.querySelector('button.conferma') as HTMLButtonElement;

  it('mostra una scelta per ogni grado e nessuna selezionata all\'inizio', () => {
    expect(cinture().length).toBe(3);
    expect(cinture().every(b => b.getAttribute('aria-checked') === 'false')).toBeTrue();
    expect(conferma().disabled).toBeTrue();
  });

  it('scegliendo una cintura la conferma la salva, chiude il primo avvio e va a Oggi', async () => {
    cinture()[1].click();
    fixture.detectChanges();
    expect(cinture()[1].getAttribute('aria-checked')).toBe('true');
    expect(conferma().textContent).toContain('Continua con la gialla');

    await fixture.componentInstance.conferma();
    expect(TestBed.inject(BeltProgressService).currentGradeId()).toBe('kyu-5');
    expect(storage.store.get('primo-avvio-completato')).toBe('1');
    expect(nav.navigateRoot).toHaveBeenCalledWith('/tabs/oggi', jasmine.anything());
  });

  it('Salta chiude il primo avvio senza impostare la cintura', async () => {
    await fixture.componentInstance.salta();
    expect(TestBed.inject(BeltProgressService).currentGradeId()).toBeNull();
    expect(storage.store.get('primo-avvio-completato')).toBe('1');
    expect(nav.navigateRoot).toHaveBeenCalled();
  });
});
