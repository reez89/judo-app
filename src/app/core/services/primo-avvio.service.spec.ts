import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { PrimoAvvioService, primoAvvioGuard } from './primo-avvio.service';
import { StorageService } from './storage.service';

class FakeStorage {
  store = new Map<string, string>();
  async get(key: string) { return this.store.get(key) ?? null; }
  async set(key: string, value: string) { this.store.set(key, value); }
}

describe('PrimoAvvioService', () => {
  let storage: FakeStorage;
  let service: PrimoAvvioService;

  beforeEach(() => {
    storage = new FakeStorage();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: StorageService, useValue: storage }]
    });
    service = TestBed.inject(PrimoAvvioService);
  });

  it('al primo avvio non è completato', async () => {
    expect(await service.completato()).toBeFalse();
  });

  it('dopo completa() resta completato anche per un nuovo servizio', async () => {
    await service.completa();
    expect(await service.completato()).toBeTrue();
    expect(storage.store.get('primo-avvio-completato')).toBe('1');
  });

  it('chi aveva già impostato una cintura non rivede il benvenuto', async () => {
    storage.store.set('belt-current-grade', 'kyu-5');
    expect(await service.completato()).toBeTrue();
  });

  it('se lo storage non risponde, non blocca l\'app nel benvenuto', async () => {
    spyOn(console, 'error');
    spyOn(storage, 'get').and.rejectWith(new Error('boom'));
    expect(await service.completato()).toBeTrue();
  });

  it('la guardia manda al benvenuto al primo avvio e lascia passare dopo', async () => {
    const router = TestBed.inject(Router);
    const run = () => TestBed.runInInjectionContext(() => primoAvvioGuard({} as never, {} as never)) as Promise<boolean | UrlTree>;
    const prima = await run();
    expect(prima instanceof UrlTree && router.serializeUrl(prima)).toBe('/benvenuto');
    await service.completa();
    expect(await run()).toBeTrue();
  });
});
