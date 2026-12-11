import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { TecnicheListPage, raggruppaPerCintura } from './tecniche-list.page';
import { ContentService } from '../../core/services/content.service';
import { StorageService } from '../../core/services/storage.service';
import { BeltProgressService } from '../../core/services/belt-progress.service';
import { Cintura, Technique } from '../../core/models/technique.model';

const t = (id: string, cat: 'nage-waza' | 'katame-waza', cintura: Cintura = 'gialla'): Technique => ({
  id, nomeGiapponese: id, nomeItaliano: id, categoria: cat, cintura,
  descrizione: '', passaggi: [], media: [], tags: []
});

class FakeStorage {
  store = new Map<string, string>();
  async get(key: string) { return this.store.get(key) ?? null; }
  async set(key: string, value: string) { this.store.set(key, value); }
}

describe('TecnicheListPage', () => {
  let page: TecnicheListPage;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: StorageService, useValue: new FakeStorage() },
        { provide: ContentService, useValue: { getTechniques: () => of([t('a', 'nage-waza'), t('b', 'katame-waza'), t('c', 'nage-waza', 'verde')]) } }
      ]
    });
    page = TestBed.runInInjectionContext(() => new TecnicheListPage());
  });

  it('mostra tutte le tecniche di default', () => {
    expect(page.risultati().length).toBe(3);
  });

  it('applica il filtro categoria', () => {
    page.setCategoria('katame-waza');
    expect(page.risultati().map(x => x.id)).toEqual(['b']);
  });

  it('raggruppa i risultati per cintura nell\'ordine dei gradi', () => {
    expect(page.sezioni().map(s => s.cintura)).toEqual(['gialla', 'verde']);
    page.setCategoria('katame-waza');
    expect(page.sezioni().map(s => s.cintura)).toEqual(['gialla']);
  });

  it('il conteggio delle studiate si aggiorna quando si segna una tecnica', async () => {
    expect(page.sezioni()[0].studiate).toBe(0);
    await TestBed.inject(BeltProgressService).toggleStudied('a');
    expect(page.sezioni()[0].studiate).toBe(1);
  });

  it('il filtro categoria è fatto di bottoni con aria-pressed coerente allo stato', () => {
    const fixture: ComponentFixture<TecnicheListPage> = TestBed.createComponent(TecnicheListPage);
    fixture.detectChanges();
    const buttons = Array.from(fixture.nativeElement.querySelectorAll('.judo-segmented button')) as HTMLElement[];
    const tutteBtn = buttons.find(b => b.textContent?.trim() === 'Tutte')!;
    expect(tutteBtn.getAttribute('aria-pressed')).toBe('true');

    const nageBtn = buttons.find(b => b.textContent?.trim() === 'Nage-waza')!;
    nageBtn.click();
    fixture.detectChanges();
    expect(nageBtn.getAttribute('aria-pressed')).toBe('true');
    expect(tutteBtn.getAttribute('aria-pressed')).toBe('false');
  });

  it('mostra un\'intestazione per ogni cintura con il conteggio', () => {
    const fixture: ComponentFixture<TecnicheListPage> = TestBed.createComponent(TecnicheListPage);
    fixture.detectChanges();
    const heads = Array.from(fixture.nativeElement.querySelectorAll('.judo-section-head h2')) as HTMLElement[];
    expect(heads.map(h => h.textContent?.trim())).toEqual(['Cintura gialla', 'Cintura verde']);
    const count = fixture.nativeElement.querySelector('.judo-section-head .count') as HTMLElement;
    expect(count.textContent?.trim()).toBe('0 di 2');
  });
});

describe('raggruppaPerCintura', () => {
  it('omette le cinture senza tecniche e conta le studiate', () => {
    const list = [t('a', 'nage-waza', 'blu'), t('b', 'nage-waza', 'gialla'), t('c', 'nage-waza', 'blu')];
    const res = raggruppaPerCintura(list, id => id === 'c');
    expect(res.map(s => [s.cintura, s.tecniche.length, s.studiate])).toEqual([['gialla', 1, 0], ['blu', 2, 1]]);
  });
});
