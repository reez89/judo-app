import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { NavController } from '@ionic/angular/standalone';
import { of } from 'rxjs';
import { AllenamentoPage, ritornoAllenamento } from './allenamento.page';
import { ContentService } from '../../core/services/content.service';
import { StorageService } from '../../core/services/storage.service';
import { DiarioService } from '../../core/services/diario.service';
import { perInputData } from './diario-formato';

class FakeStorage {
  store = new Map<string, string>();
  async get(key: string) { return this.store.get(key) ?? null; }
  async set(key: string, value: string) { this.store.set(key, value); }
}

const TECNICHE = [
  { id: 'uchi-mata', nomeGiapponese: 'Uchi-mata', nomeItaliano: 'Falciata interna' },
  { id: 'o-goshi', nomeGiapponese: 'O-goshi', nomeItaliano: "Grande proiezione d'anca" },
  { id: 'tai-otoshi', nomeGiapponese: 'Tai-otoshi', nomeItaliano: 'Caduta del corpo' },
];

const GRADI = [
  { id: 'g1', order: 1, gradeLabel: '6° Kyu', beltColor: 'bianca', disclaimer: '', sources: [], sections: [{ id: 's', title: 'N', techniqueIds: ['tai-otoshi'] }] },
];

describe('ritornoAllenamento', () => {
  it('torna a Oggi se aperto da Oggi, altrimenti al Diario', () => {
    expect(ritornoAllenamento('/tabs/oggi/allenamento')).toEqual({ href: '/tabs/oggi', testo: 'Oggi' });
    expect(ritornoAllenamento('/tabs/diario/nuovo')).toEqual({ href: '/tabs/diario', testo: 'Diario' });
  });
});

describe('AllenamentoPage', () => {
  let nav: jasmine.SpyObj<NavController>;
  let diario: DiarioService;

  beforeEach(() => {
    nav = jasmine.createSpyObj<NavController>('NavController', ['navigateBack']);
    nav.navigateBack.and.resolveTo(true);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'tabs/diario/nuovo', component: AllenamentoPage },
          { path: 'tabs/diario/:id', component: AllenamentoPage },
          { path: 'tabs/oggi/allenamento', component: AllenamentoPage },
        ]),
        { provide: StorageService, useClass: FakeStorage },
        { provide: NavController, useValue: nav },
        { provide: ContentService, useValue: { getTechniques: () => of(TECNICHE), getBeltGrades: () => of(GRADI) } },
      ]
    });
    diario = TestBed.inject(DiarioService);
  });

  async function apri(url: string) {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl(url, AllenamentoPage);
    harness.detectChanges();
    return { harness, page, el: harness.routeNativeElement as HTMLElement };
  }

  it('registra un nuovo allenamento e torna a Oggi', async () => {
    const { page } = await apri('/tabs/oggi/allenamento');
    page.data.set('2026-12-09');
    page.ora.set('19:00');
    page.durata.set(120);
    page.tipo.set('gara');
    page.intensita.set(5);
    page.nota.set('Prima gara');
    page.aggiungiTecnica('uchi-mata');
    await page.salva();
    const v = diario.voci()[0];
    expect(v).toEqual(jasmine.objectContaining({
      inizio: new Date('2026-12-09T19:00').toISOString(), durataMin: 120, tipo: 'gara', intensita: 5,
      nota: 'Prima gara', tecniche: ['uchi-mata'],
    }));
    expect(nav.navigateBack).toHaveBeenCalledWith('/tabs/oggi');
  });

  it('si registra subito: dettagli chiusi e pulsante con tipo e durata', async () => {
    const { page, el, harness } = await apri('/tabs/diario/nuovo');
    (el.querySelector('.tipo.randori') as HTMLButtonElement).click();
    harness.detectChanges();
    expect(el.querySelector('.corpo')).toBeNull();
    expect(el.querySelector('.judo-fab-bar button')!.textContent).toContain('Registra · Randori 1 h 30');
    await page.salva();
    expect(diario.voci()[0].tipo).toBe('randori');
  });

  it('i pulsanti Oggi/Ieri cambiano la data e − / + la durata', async () => {
    const { page, el, harness } = await apri('/tabs/diario/nuovo');
    const ieri = new Date();
    ieri.setDate(ieri.getDate() - 1);
    (el.querySelectorAll('.giorni button')[1] as HTMLButtonElement).click();
    expect(page.data()).toBe(perInputData(ieri));
    expect(page.giorno()).toBe('ieri');
    const [meno, piu] = Array.from(el.querySelectorAll('.passi button')) as HTMLButtonElement[];
    piu.click();
    expect(page.durata()).toBe(105);
    meno.click();
    meno.click();
    expect(page.durata()).toBe(75);
    (el.querySelectorAll('.giorni button')[2] as HTMLButtonElement).click();
    harness.detectChanges();
    expect(el.querySelector('input[type="date"]')).not.toBeNull();
  });

  it("propone ora e durata dell'ultimo allenamento", async () => {
    await diario.aggiungi({ inizio: new Date('2026-12-08T19:00').toISOString(), durataMin: 120, tipo: 'allenamento', nota: '', tecniche: [] });
    const { page, el, harness } = await apri('/tabs/diario/nuovo');
    const btn = el.querySelector('.ultima') as HTMLButtonElement;
    expect(btn.textContent).toContain('19:00 · 2 h');
    btn.click();
    harness.detectChanges();
    expect(page.ora()).toBe('19:00');
    expect(page.durata()).toBe(120);
    expect(el.querySelector('.ultima')).toBeNull();
  });

  it('suggerisce le tecniche del programma e quelle provate di recente, da toccare', async () => {
    await diario.aggiungi({ inizio: new Date('2026-12-08T19:00').toISOString(), durataMin: 90, tipo: 'allenamento', nota: '', tecniche: ['o-goshi'] });
    const { page, el, harness } = await apri('/tabs/diario/nuovo');
    expect(el.querySelector('.riga')!.textContent).toContain('Suggerite: Tai-otoshi, O-goshi');
    page.apri('tecniche');
    harness.detectChanges();
    const testo = el.querySelector('.corpo')!.textContent!;
    expect(testo).toContain('Del tuo programma · cintura bianca');
    expect(testo).toContain('Provate di recente');
    const chip = Array.from(el.querySelectorAll('.chip')).find(c => c.textContent!.includes('Tai-otoshi')) as HTMLButtonElement;
    chip.click();
    harness.detectChanges();
    expect(page.tecnicheScelte()).toEqual(['tai-otoshi']);
    expect(chip.getAttribute('aria-pressed')).toBe('true');
    chip.click();
    expect(page.tecnicheScelte()).toEqual([]);
  });

  it('cerca e aggiunge una tecnica fuori dai suggerimenti, e la toglie', async () => {
    const { page, el, harness } = await apri('/tabs/diario/nuovo');
    page.apri('tecniche');
    harness.detectChanges();
    (Array.from(el.querySelectorAll('.chip')).find(c => c.textContent!.includes('Cerca')) as HTMLButtonElement).click();
    page.ricerca.set('falciata');
    harness.detectChanges();
    const risultati = el.querySelectorAll('.risultati button');
    expect(risultati.length).toBe(1);
    (risultati[0] as HTMLButtonElement).click();
    harness.detectChanges();
    expect(el.querySelector('.corpo')!.textContent).toContain('Scelte da te');
    expect(page.ricerca()).toBe('');
    page.togli('uchi-mata');
    expect(page.tecnicheScelte()).toEqual([]);
  });

  it("intensità a parole e spunti per la nota", async () => {
    const { page, el, harness } = await apri('/tabs/diario/nuovo');
    page.apri('intensita');
    page.apri('nota');
    harness.detectChanges();
    (Array.from(el.querySelectorAll('.intensita button')).find(b => b.textContent!.includes('Intenso')) as HTMLButtonElement).click();
    expect(page.intensita()).toBe(4);
    const spunti = Array.from(el.querySelectorAll('.chip.lilla')) as HTMLButtonElement[];
    spunti[0].click();
    page.nota.set(page.nota() + 'uchi-mata da destra');
    spunti[1].click();
    expect(page.nota()).toBe('Cosa è andato bene: uchi-mata da destra\nDa ripassare: ');
  });

  it('con durata non valida non si può salvare', async () => {
    const { page, el, harness } = await apri('/tabs/diario/nuovo');
    page.durata.set(0);
    harness.detectChanges();
    expect((el.querySelector('.judo-fab-bar button') as HTMLButtonElement).disabled).toBeTrue();
  });

  it('modifica un allenamento esistente', async () => {
    const id = (await diario.aggiungi({
      inizio: new Date('2026-12-09T19:00').toISOString(), durataMin: 90, tipo: 'randori', nota: 'Vecchia', tecniche: ['o-goshi'], intensita: 3,
    }))!;
    const { page } = await apri('/tabs/diario/' + id);
    expect(page.data()).toBe('2026-12-09');
    expect(page.ora()).toBe('19:00');
    expect(page.tipo()).toBe('randori');
    expect(page.intensita()).toBe(3);
    expect(page.tecnicheScelte()).toEqual(['o-goshi']);
    expect(page.aperti()).toEqual(['tecniche', 'intensita', 'nota']);
    expect(page.etichettaSalva()).toBe('Salva · Randori 1 h 30');
    page.nota.set('Nuova');
    await page.salva();
    expect(diario.voce(id)!.nota).toBe('Nuova');
    expect(nav.navigateBack).toHaveBeenCalledWith('/tabs/diario');
  });

  it('con un link diretto compila il modulo quando il diario finisce di caricarsi', async () => {
    const storage = TestBed.inject(StorageService) as unknown as FakeStorage;
    storage.store.set('diario', JSON.stringify([{
      id: 'x1', inizio: new Date('2026-12-09T19:00').toISOString(), durataMin: 75, tipo: 'kata', nota: 'Nage-no-kata', tecniche: [],
    }]));
    const { page, harness, el } = await apri('/tabs/diario/x1');
    expect(el.textContent).not.toContain('non trovato');
    await diario.load();
    harness.detectChanges();
    expect(page.durata()).toBe(75);
    expect(page.nota()).toBe('Nage-no-kata');
  });

  it('elimina solo dopo la conferma', async () => {
    const id = (await diario.aggiungi({
      inizio: new Date('2026-12-09T19:00').toISOString(), durataMin: 90, tipo: 'randori', nota: '', tecniche: [],
    }))!;
    const { page } = await apri('/tabs/diario/' + id);
    await page.elimina();
    expect(diario.voce(id)).toBeDefined();
    expect(page.confermaElimina()).toBeTrue();
    await page.elimina();
    expect(diario.voce(id)).toBeUndefined();
  });

  it('se il salvataggio fallisce lo dice e resta sul modulo', async () => {
    spyOn(console, 'error');
    const { page } = await apri('/tabs/diario/nuovo');
    spyOn(TestBed.inject(StorageService), 'set').and.rejectWith(new Error('boom'));
    await page.salva();
    expect(page.errore()).toContain('Non sono riuscito a salvare');
    expect(nav.navigateBack).not.toHaveBeenCalled();
  });
});
