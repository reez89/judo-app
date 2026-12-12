import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { of } from 'rxjs';
import { ActivatedRoute } from '@angular/router';
import { TecnicaDetailPage, kanjiDaDidascalia, ritornoDa } from './tecnica-detail.page';
import { ContentService } from '../../core/services/content.service';
import { FavoritesService } from '../../core/services/favorites.service';
import { BeltProgressService } from '../../core/services/belt-progress.service';
import { StorageService } from '../../core/services/storage.service';
import { MediaComponent } from '../../shared/media/media.component';
import { DiarioService } from '../../core/services/diario.service';
import { Technique } from '../../core/models/technique.model';

const tech: Technique = {
  id: 'osoto-gari', nomeGiapponese: 'Osoto-gari', nomeItaliano: 'Grande falciata esterna',
  categoria: 'nage-waza', cintura: 'gialla', descrizione: 'desc', passaggi: ['p1'],
  media: [{ tipo: 'placeholder', src: 'assets/media/placeholder.svg' }], tags: []
};

class FakeStorage {
  store = new Map<string, string>();
  async get(key: string) { return this.store.get(key) ?? null; }
  async set(key: string, value: string) { this.store.set(key, value); }
}

describe('TecnicaDetailPage', () => {
  let page: TecnicaDetailPage;
  let storage: FakeStorage;

  beforeEach(() => {
    storage = new FakeStorage();
    TestBed.configureTestingModule({
      providers: [
        { provide: ContentService, useValue: { getTechnique: () => of(tech) } },
        { provide: StorageService, useValue: storage },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => 'osoto-gari' } } } }
      ]
    });
    page = TestBed.runInInjectionContext(() => new TecnicaDetailPage());
  });

  it('carica la tecnica dalla route', () => {
    expect(page.tecnica()?.nomeGiapponese).toBe('Osoto-gari');
  });

  it('toggleFav inverte lo stato preferito della tecnica', async () => {
    expect(page.isFav()).toBeFalse();
    await page.toggleFav();
    expect(page.isFav()).toBeTrue();
    expect(TestBed.inject(FavoritesService).isFavorite('osoto-gari')).toBeTrue();
  });

  it('toggleStudiata inverte lo stato studiata della tecnica', async () => {
    expect(page.isStudiata()).toBeFalse();
    await page.toggleStudiata();
    expect(page.isStudiata()).toBeTrue();
  });

  it('dice quante volte la tecnica è stata provata negli allenamenti', async () => {
    expect(page.provata()).toBeNull();
    const diario = TestBed.inject(DiarioService);
    await diario.aggiungi({ inizio: new Date('2026-12-02T19:00').toISOString(), durataMin: 90, tipo: 'randori', nota: '', tecniche: ['osoto-gari'] });
    await diario.aggiungi({ inizio: new Date('2026-12-09T19:00').toISOString(), durataMin: 90, tipo: 'randori', nota: '', tecniche: ['osoto-gari'] });
    expect(page.provata()).toEqual({ volte: 2, ultima: '9 dicembre' });
  });

  it('riflette preferiti e studiate caricati dopo l\'apertura della pagina (deep link)', async () => {
    expect(page.isFav()).toBeFalse();
    expect(page.isStudiata()).toBeFalse();

    storage.store.set('favorites', JSON.stringify(['osoto-gari']));
    storage.store.set('belt-studied-techniques', JSON.stringify(['osoto-gari']));
    await TestBed.inject(FavoritesService).load();
    await TestBed.inject(BeltProgressService).load();

    expect(page.isFav()).toBeTrue();
    expect(page.isStudiata()).toBeTrue();
  });

  it('passa il nome giapponese come altFallback al componente media', () => {
    const fixture = TestBed.createComponent(TecnicaDetailPage);
    fixture.detectChanges();
    const media = fixture.debugElement.query(By.directive(MediaComponent)).componentInstance as MediaComponent;
    expect(media.altFallback).toBe('Osoto-gari');
  });

  it('il bottone preferito espone aria-label e aria-pressed coerenti con lo stato', async () => {
    const fixture = TestBed.createComponent(TecnicaDetailPage);
    fixture.detectChanges();
    const favButton = fixture.nativeElement.querySelector('ion-button.fav-btn') as HTMLElement;
    expect(favButton.getAttribute('aria-label')).toBe('Aggiungi ai preferiti');
    expect(favButton.getAttribute('aria-pressed')).toBe('false');

    await fixture.componentInstance.toggleFav();
    fixture.detectChanges();
    expect(favButton.getAttribute('aria-label')).toBe('Rimuovi dai preferiti');
    expect(favButton.getAttribute('aria-pressed')).toBe('true');
  });

  it('il pulsante fluttuante studiata cambia testo e aria-pressed con lo stato', async () => {
    const fixture = TestBed.createComponent(TecnicaDetailPage);
    fixture.detectChanges();
    const studiataButton = fixture.nativeElement.querySelector('button.studiata-btn') as HTMLElement;
    expect(studiataButton.textContent?.trim()).toBe('Segna come studiata');
    expect(studiataButton.getAttribute('aria-pressed')).toBe('false');

    studiataButton.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(studiataButton.textContent?.trim()).toBe('Studiata');
    expect(studiataButton.getAttribute('aria-pressed')).toBe('true');
  });

  it('i passaggi sono numerati in card pastello', () => {
    const fixture = TestBed.createComponent(TecnicaDetailPage);
    fixture.detectChanges();
    const steps = fixture.nativeElement.querySelectorAll('ol.passi li');
    expect(steps.length).toBe(1);
    expect((steps[0] as HTMLElement).textContent).toContain('p1');
  });
});

describe('kanjiDaDidascalia', () => {
  const base: Technique = { ...tech, media: [] };
  it('estrae il kanji dalla didascalia del video Kodokan', () => {
    expect(kanjiDaDidascalia({ ...base, media: [{ tipo: 'video', src: 'x.mp4', didascalia: '大外刈 / O-soto-gari' }] })).toBe('大外刈');
  });
  it('restituisce stringa vuota senza video o senza kanji', () => {
    expect(kanjiDaDidascalia(base)).toBe('');
    expect(kanjiDaDidascalia({ ...base, media: [{ tipo: 'video', src: 'x.mp4', didascalia: 'O-soto-gari' }] })).toBe('');
    expect(kanjiDaDidascalia(undefined)).toBe('');
  });
});

describe('ritornoDa', () => {
  it('dalla scheda aperta da un grado torna a quel grado', () => {
    expect(ritornoDa('/tabs/cinture/kyu-4/tecnica/kouchi-gari')).toEqual({ href: '/tabs/cinture/kyu-4', testo: 'Cinture' });
  });
  it('dalla scheda aperta dai preferiti torna ai preferiti', () => {
    expect(ritornoDa('/tabs/preferiti/osoto-gari')).toEqual({ href: '/tabs/preferiti', testo: 'Preferiti' });
  });
  it('dalla lista Tecniche (o da un url sconosciuto) torna a Tecniche', () => {
    expect(ritornoDa('/tabs/tecniche/osoto-gari')).toEqual({ href: '/tabs/tecniche', testo: 'Tecniche' });
    expect(ritornoDa('/')).toEqual({ href: '/tabs/tecniche', testo: 'Tecniche' });
  });
  it('dalla scheda aperta da Oggi torna a Oggi', () => {
    expect(ritornoDa('/tabs/oggi/uchi-mata')).toEqual({ href: '/tabs/oggi', testo: 'Oggi' });
  });
  it('ignora query e frammento', () => {
    expect(ritornoDa('/tabs/preferiti/osoto-gari?x=1#y').href).toBe('/tabs/preferiti');
  });
});
