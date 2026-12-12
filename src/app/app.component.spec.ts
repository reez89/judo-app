import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AppComponent } from './app.component';
import { FavoritesService } from './core/services/favorites.service';
import { BeltProgressService } from './core/services/belt-progress.service';
import { StorageService } from './core/services/storage.service';
import { ThemeService } from './core/services/theme.service';
import { DiarioService } from './core/services/diario.service';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

class FakeStorage {
  store = new Map<string, string>();
  async get(key: string) { return this.store.get(key) ?? null; }
  async set(key: string, value: string) { this.store.set(key, value); }
}

const PROVIDERS = [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), { provide: StorageService, useClass: FakeStorage }];

describe('AppComponent', () => {
  it('should create the app', async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: PROVIDERS
    }).compileComponents();

    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('carica favorites e belt progress all\'avvio', async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: PROVIDERS
    }).compileComponents();

    const favorites = TestBed.inject(FavoritesService);
    const progress = TestBed.inject(BeltProgressService);
    const favoritesLoadSpy = spyOn(favorites, 'load').and.callThrough();
    const progressLoadSpy = spyOn(progress, 'load').and.callThrough();

    TestBed.createComponent(AppComponent);

    expect(favoritesLoadSpy).toHaveBeenCalled();
    expect(progressLoadSpy).toHaveBeenCalled();
  });

  it('carica il diario all\'avvio', async () => {
    await TestBed.configureTestingModule({ imports: [AppComponent], providers: PROVIDERS }).compileComponents();
    const diario = TestBed.inject(DiarioService);
    const loadSpy = spyOn(diario, 'load').and.callThrough();
    TestBed.createComponent(AppComponent);
    expect(loadSpy).toHaveBeenCalled();
  });

  it('inizializza il tema (status bar) all\'avvio', async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: PROVIDERS
    }).compileComponents();

    const theme = TestBed.inject(ThemeService);
    const themeInitSpy = spyOn(theme, 'init');

    TestBed.createComponent(AppComponent);

    expect(themeInitSpy).toHaveBeenCalled();
  });
});
