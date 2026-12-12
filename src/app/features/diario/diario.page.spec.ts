import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { DiarioPage } from './diario.page';
import { ContentService } from '../../core/services/content.service';
import { StorageService } from '../../core/services/storage.service';
import { SaluteGateway } from '../../core/services/salute.gateway';
import { DiarioService } from '../../core/services/diario.service';
import { FakeSaluteGateway } from '../../core/services/salute.fake';
import { DatiAllenamento } from '../../core/models/allenamento.model';

class FakeStorage {
  store = new Map<string, string>();
  async get(key: string) { return this.store.get(key) ?? null; }
  async set(key: string, value: string) { this.store.set(key, value); }
}

const TECNICHE = [
  { id: 'uchi-mata', nomeGiapponese: 'Uchi-mata' },
  { id: 'o-goshi', nomeGiapponese: 'O-goshi' },
];

function adesso(giorniFa: number, ore = 19): string {
  const d = new Date();
  d.setDate(d.getDate() - giorniFa);
  d.setHours(ore, 0, 0, 0);
  return d.toISOString();
}

function dati(inizio: string, extra: Partial<DatiAllenamento> = {}): DatiAllenamento {
  return { inizio, durataMin: 90, tipo: 'randori', nota: '', tecniche: [], ...extra };
}

describe('DiarioPage', () => {
  let gateway: FakeSaluteGateway;
  let diario: DiarioService;

  beforeEach(() => {
    gateway = new FakeSaluteGateway();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'tabs/diario', component: DiarioPage }]),
        { provide: StorageService, useClass: FakeStorage },
        { provide: SaluteGateway, useValue: gateway },
        { provide: ContentService, useValue: { getTechniques: () => of(TECNICHE) } },
      ]
    });
    diario = TestBed.inject(DiarioService);
  });

  async function apri(url = '/tabs/diario') {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl(url, DiarioPage);
    await page.ionViewWillEnter();
    harness.detectChanges();
    return { harness, page, el: harness.routeNativeElement as HTMLElement };
  }

  it('vuoto invita a registrare il primo allenamento', async () => {
    gateway.stato = 'non-supportata';
    const { el } = await apri();
    expect(el.textContent).toContain('Nessun allenamento');
    expect(el.querySelector('.vuoto a')!.getAttribute('href')).toBe('/tabs/diario/nuovo');
    expect(el.querySelector('.salute')).toBeNull();
  });

  it('elenca gli allenamenti con il riepilogo del mese', async () => {
    gateway.stato = 'non-supportata';
    await diario.aggiungi(dati(adesso(0), { nota: 'Lavoro su uchi-mata', tecniche: ['uchi-mata'] }));
    const { el } = await apri();
    expect(el.querySelector('.riepilogo')!.textContent).toContain('1 allenamento');
    expect(el.querySelector('.riepilogo .judo-chip')!.textContent).toContain('Uchi-mata · 1');
    const voce = el.querySelector('ion-item')!;
    expect(voce.textContent).toContain('Randori · 1 h 30');
    expect(voce.textContent).toContain('Lavoro su uchi-mata');
  });

  it('con ?tecnica= mostra solo gli allenamenti con quella tecnica', async () => {
    gateway.stato = 'non-supportata';
    await diario.aggiungi(dati(adesso(1), { tecniche: ['uchi-mata'] }));
    await diario.aggiungi(dati(adesso(2), { tecniche: ['o-goshi'] }));
    const { el } = await apri('/tabs/diario?tecnica=uchi-mata');
    expect(el.querySelector('.filtro')!.textContent).toContain('Uchi-mata');
    expect(el.querySelectorAll('ion-item').length).toBe(1);
  });

  it('propone di collegare Health Connect e poi la card sparisce', async () => {
    const { el, harness } = await apri();
    expect(el.querySelector('.salute h2')!.textContent).toContain('Collega Health Connect');
    (el.querySelector('.salute .judo-pill') as HTMLButtonElement).click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(el.querySelector('.salute')).toBeNull();
    expect(el.querySelector('.riga-salute')!.textContent).toContain('collegato');
  });

  it('"Non ora" toglie la card e lascia il collegamento in fondo', async () => {
    const { el, harness } = await apri();
    (el.querySelectorAll('.salute .judo-testo')[0] as HTMLButtonElement).click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(el.querySelector('.salute')).toBeNull();
    expect(el.querySelector('.riga-salute')!.textContent).toContain('non collegato');
  });

  it('mostra le sessioni da Health Connect e propone di unire quella sovrapposta', async () => {
    gateway.concessi = { scrittura: true, lettura: true, frequenza: true, calorie: true };
    await diario.aggiungi(dati(adesso(1)));
    const inizio = new Date(adesso(1)).getTime() + 5 * 60_000;
    gateway.esterne = [{ id: 'w1', inizio, fine: inizio + 80 * 60_000, tipo: 'arti-marziali' }];
    const { el } = await apri();
    const proposta = el.querySelector('.proposta')!;
    expect(proposta.textContent).toContain('Arti marziali');
    expect(proposta.querySelector('.judo-pill')!.textContent).toContain('Unisci');
  });
});
