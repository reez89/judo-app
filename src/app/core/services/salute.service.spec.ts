import { TestBed } from '@angular/core/testing';
import { SaluteService } from './salute.service';
import { SaluteGateway } from './salute.gateway';
import { StorageService } from './storage.service';
import { FakeSaluteGateway, TUTTI_I_PERMESSI } from './salute.fake';

class FakeStorage {
  store = new Map<string, string>();
  async get(key: string) { return this.store.get(key) ?? null; }
  async set(key: string, value: string) { this.store.set(key, value); }
}

describe('SaluteService', () => {
  let service: SaluteService;
  let gateway: FakeSaluteGateway;
  let storage: FakeStorage;

  beforeEach(() => {
    gateway = new FakeSaluteGateway();
    storage = new FakeStorage();
    TestBed.configureTestingModule({
      providers: [{ provide: SaluteGateway, useValue: gateway }, { provide: StorageService, useValue: storage }]
    });
    service = TestBed.inject(SaluteService);
  });

  it('senza permessi è da collegare', async () => {
    await service.aggiorna();
    expect(service.stato()).toBe('da-collegare');
    expect(service.puoScrivere()).toBeFalse();
  });

  it('con i permessi già concessi è collegata', async () => {
    gateway.concessi = TUTTI_I_PERMESSI;
    await service.aggiorna();
    expect(service.stato()).toBe('collegata');
    expect(service.puoScrivere()).toBeTrue();
    expect(service.puoLeggere()).toBeTrue();
  });

  it('collega chiede i permessi', async () => {
    await service.aggiorna();
    await service.collega();
    expect(service.stato()).toBe('collegata');
  });

  it('se i permessi vengono negati resta da collegare', async () => {
    gateway.daConcedere = { scrittura: false, lettura: false, frequenza: false, calorie: false };
    await service.aggiorna();
    await service.collega();
    expect(service.stato()).toBe('da-collegare');
  });

  it('senza Health Connect installato, collega apre il Play Store', async () => {
    gateway.stato = 'da-installare';
    await service.aggiorna();
    expect(service.stato()).toBe('da-installare');
    await service.collega();
    expect(gateway.installata).toBeTrue();
  });

  it('sul web non è supportata', async () => {
    gateway.stato = 'non-supportata';
    await service.aggiorna();
    expect(service.stato()).toBe('non-supportata');
  });

  it('se la piattaforma non risponde non rifiuta', async () => {
    spyOn(console, 'error');
    spyOn(gateway, 'disponibilita').and.rejectWith(new Error('boom'));
    await expectAsync(service.aggiorna()).toBeResolved();
    expect(service.stato()).toBe('non-supportata');
  });

  it('"Non ora" viene ricordato', async () => {
    await service.nonOra();
    expect(service.rimandata()).toBeTrue();
    const altro = TestBed.runInInjectionContext(() => new SaluteService());
    await altro.aggiorna();
    expect(altro.rimandata()).toBeTrue();
  });
});
