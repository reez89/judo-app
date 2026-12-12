import { TestBed } from '@angular/core/testing';
import { DOCUMENT } from '@angular/common';
import { Capacitor } from '@capacitor/core';
import { PREFERENZA_SCURO, ThemeService } from './theme.service';
import { StorageService } from './storage.service';

class FakeStorage {
  store = new Map<string, string>();
  async get(key: string) { return this.store.get(key) ?? null; }
  async set(key: string, value: string) { this.store.set(key, value); }
}

class FakeMedia {
  private ascoltatori: ((e: { matches: boolean }) => void)[] = [];
  constructor(public matches: boolean) {}
  addEventListener(_: string, fn: (e: { matches: boolean }) => void) { this.ascoltatori.push(fn); }
  cambia(matches: boolean) { this.matches = matches; this.ascoltatori.forEach(fn => fn({ matches })); }
}

describe('ThemeService', () => {
  let service: ThemeService;
  let storage: FakeStorage;
  let media: FakeMedia;
  let root: HTMLElement;

  function crea(sistemaScuro: boolean) {
    media = new FakeMedia(sistemaScuro);
    TestBed.configureTestingModule({
      providers: [
        { provide: StorageService, useClass: FakeStorage },
        { provide: PREFERENZA_SCURO, useValue: media },
      ]
    });
    storage = TestBed.inject(StorageService) as unknown as FakeStorage;
    service = TestBed.inject(ThemeService);
    root = TestBed.inject(DOCUMENT).documentElement;
  }

  beforeEach(() => spyOn(Capacitor, 'isNativePlatform').and.returnValue(false));
  afterEach(() => {
    root.classList.remove('ion-palette-dark');
    root.style.colorScheme = '';
  });

  it('senza una scelta salvata segue il telefono', async () => {
    crea(true);
    await service.init();
    expect(service.tema()).toBe('sistema');
    expect(service.scuro()).toBeTrue();
    expect(root.classList.contains('ion-palette-dark')).toBeTrue();
    expect(root.style.colorScheme).toBe('dark');
  });

  it('in automatico cambia insieme al telefono', async () => {
    crea(false);
    await service.init();
    expect(root.classList.contains('ion-palette-dark')).toBeFalse();
    media.cambia(true);
    expect(service.scuro()).toBeTrue();
    expect(root.classList.contains('ion-palette-dark')).toBeTrue();
  });

  it('la scelta manuale vince sul telefono e viene salvata', async () => {
    crea(true);
    await service.init();
    await service.imposta('chiaro');
    expect(service.scuro()).toBeFalse();
    expect(root.classList.contains('ion-palette-dark')).toBeFalse();
    expect(storage.store.get('tema')).toBe('chiaro');
    media.cambia(false);
    media.cambia(true);
    expect(service.scuro()).toBeFalse();
  });

  it('al riavvio riprende la scelta salvata', async () => {
    crea(false);
    storage.store.set('tema', 'scuro');
    await service.init();
    expect(service.tema()).toBe('scuro');
    expect(root.classList.contains('ion-palette-dark')).toBeTrue();
  });

  it('ignora un valore salvato non valido', async () => {
    crea(false);
    storage.store.set('tema', 'viola');
    await service.init();
    expect(service.tema()).toBe('sistema');
  });

  it('non rifiuta mai, nemmeno se la lettura o il salvataggio falliscono', async () => {
    crea(false);
    spyOn(console, 'error');
    spyOn(storage, 'get').and.rejectWith(new Error('boom'));
    spyOn(storage, 'set').and.rejectWith(new Error('boom'));
    await expectAsync(service.init()).toBeResolved();
    await expectAsync(service.imposta('scuro')).toBeResolved();
    expect(service.scuro()).toBeTrue();
  });
});
