import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { DiarioService } from './diario.service';
import { SaluteService } from './salute.service';
import { SaluteGateway } from './salute.gateway';
import { StorageService } from './storage.service';
import { ContentService } from './content.service';
import { FakeSaluteGateway, TUTTI_I_PERMESSI } from './salute.fake';
import { DatiAllenamento } from '../models/allenamento.model';

class FakeStorage {
  store = new Map<string, string>();
  async get(key: string) { return this.store.get(key) ?? null; }
  async set(key: string, value: string) { this.store.set(key, value); }
}

const t = (s: string) => new Date(s).getTime();

function dati(inizio: string, extra: Partial<DatiAllenamento> = {}): DatiAllenamento {
  return { inizio: new Date(inizio).toISOString(), durataMin: 90, tipo: 'randori', nota: 'Lavoro su uchi-mata', tecniche: [], ...extra };
}

describe('DiarioService', () => {
  let service: DiarioService;
  let salute: SaluteService;
  let gateway: FakeSaluteGateway;
  let storage: FakeStorage;

  beforeEach(() => {
    gateway = new FakeSaluteGateway();
    storage = new FakeStorage();
    TestBed.configureTestingModule({
      providers: [
        { provide: SaluteGateway, useValue: gateway },
        { provide: StorageService, useValue: storage },
        { provide: ContentService, useValue: { getTechniques: () => of([{ id: 'uchi-mata', nomeGiapponese: 'Uchi-mata' }]) } },
      ]
    });
    service = TestBed.inject(DiarioService);
    salute = TestBed.inject(SaluteService);
  });

  async function collega(): Promise<void> {
    gateway.concessi = TUTTI_I_PERMESSI;
    await salute.aggiorna();
  }

  describe('senza Health Connect', () => {
    it('aggiunge, ordina dal più recente e salva', async () => {
      await service.aggiungi(dati('2026-12-02T19:00'));
      const id = await service.aggiungi(dati('2026-12-09T19:00', { intensita: 4 }));
      expect(service.voci().map(v => v.id)[0]).toBe(id!);
      const ricaricato = TestBed.runInInjectionContext(() => new DiarioService());
      await ricaricato.load();
      expect(ricaricato.voci().length).toBe(2);
      expect(ricaricato.voci()[0].intensita).toBe(4);
      expect(ricaricato.voci()[0].daInviare).toBeTrue();
    });

    it('modifica sostituisce i campi, anche togliendo l\'intensità', async () => {
      const id = (await service.aggiungi(dati('2026-12-09T19:00', { intensita: 3 })))!;
      await service.modifica(id, dati('2026-12-09T18:30', { nota: '  Kata  ', tipo: 'kata' }));
      const v = service.voce(id)!;
      expect(v.nota).toBe('Kata');
      expect(v.tipo).toBe('kata');
      expect(v.intensita).toBeUndefined();
    });

    it('elimina', async () => {
      const id = (await service.aggiungi(dati('2026-12-09T19:00')))!;
      await service.elimina(id);
      expect(service.voci()).toEqual([]);
    });

    it('se il salvataggio fallisce non cambia nulla e lo segnala', async () => {
      spyOn(console, 'error');
      spyOn(storage, 'set').and.rejectWith(new Error('boom'));
      expect(await service.aggiungi(dati('2026-12-09T19:00'))).toBeUndefined();
      expect(service.voci()).toEqual([]);
    });

    it('statisticheTecnica conta gli allenamenti con la tecnica', async () => {
      await service.aggiungi(dati('2026-12-02T19:00', { tecniche: ['uchi-mata'] }));
      await service.aggiungi(dati('2026-12-09T19:00', { tecniche: ['uchi-mata', 'o-goshi'] }));
      expect(service.statisticheTecnica('uchi-mata')).toEqual({ volte: 2, ultima: new Date('2026-12-09T19:00').toISOString() });
    });
  });

  describe('invio a Health Connect', () => {
    it('scrive una sessione con titolo, nota e tecniche', async () => {
      await collega();
      const id = (await service.aggiungi(dati('2026-12-09T19:00', { tecniche: ['uchi-mata'] })))!;
      const v = service.voce(id)!;
      expect(v.collegamento?.origine).toBe('app');
      expect(v.daInviare).toBeFalse();
      expect(gateway.scritte.get(v.collegamento!.id)).toEqual({
        inizio: t('2026-12-09T19:00'), fine: t('2026-12-09T20:30'),
        titolo: 'Judo · Randori', note: 'Lavoro su uchi-mata\n\nTecniche: Uchi-mata',
      });
    });

    it('gli allenamenti inseriti prima del collegamento vengono inviati dopo', async () => {
      await service.aggiungi(dati('2026-12-09T19:00'));
      expect(gateway.scritte.size).toBe(0);
      await collega();
      await service.invia();
      expect(gateway.scritte.size).toBe(1);
    });

    it('una modifica riscrive la sessione', async () => {
      await collega();
      const id = (await service.aggiungi(dati('2026-12-09T19:00')))!;
      const vecchio = service.voce(id)!.collegamento!.id;
      await service.modifica(id, dati('2026-12-09T19:00', { nota: 'Nuova nota' }));
      expect(gateway.scritte.has(vecchio)).toBeFalse();
      expect([...gateway.scritte.values()].map(s => s.note)).toEqual(['Nuova nota']);
    });

    it('una cancellazione toglie la sessione', async () => {
      await collega();
      const id = (await service.aggiungi(dati('2026-12-09T19:00')))!;
      await service.elimina(id);
      expect(gateway.scritte.size).toBe(0);
    });

    it('se l\'invio fallisce il diario si salva comunque e riprova dopo', async () => {
      spyOn(console, 'error');
      await collega();
      gateway.guasto = true;
      const id = (await service.aggiungi(dati('2026-12-09T19:00')))!;
      expect(service.voce(id)!.daInviare).toBeTrue();
      gateway.guasto = false;
      await service.invia();
      expect(service.voce(id)!.daInviare).toBeFalse();
      expect(gateway.scritte.size).toBe(1);
    });

    it('una cancellazione fallita resta in coda', async () => {
      spyOn(console, 'error');
      await collega();
      const id = (await service.aggiungi(dati('2026-12-09T19:00')))!;
      gateway.guasto = true;
      await service.elimina(id);
      expect(gateway.scritte.size).toBe(1);
      gateway.guasto = false;
      await service.invia();
      expect(gateway.scritte.size).toBe(0);
    });
  });

  describe('importazione', () => {
    const sessione = { id: 'watch-1', inizio: t('2026-12-09T19:05'), fine: t('2026-12-09T20:25'), tipo: 'arti-marziali' as const };
    const ora = t('2026-12-12T10:00');

    it('senza permesso di lettura non propone nulla', async () => {
      gateway.esterne = [sessione];
      await service.cercaProposte(ora);
      expect(service.proposte()).toEqual([]);
    });

    it('propone le sessioni degli ultimi 30 giorni', async () => {
      await collega();
      gateway.esterne = [sessione, { ...sessione, id: 'vecchia', inizio: t('2026-10-01T19:00'), fine: t('2026-10-01T20:00') }];
      await service.cercaProposte(ora);
      expect(service.proposte().map(p => p.sessione.id)).toEqual(['watch-1']);
      expect(service.proposte()[0].unisciCon).toBeUndefined();
    });

    it('importa come nuovo allenamento con frequenza e calorie', async () => {
      await collega();
      gateway.esterne = [{ ...sessione, note: 'Dal Fitbit' }];
      gateway.dati = { fcMedia: 128, fcMax: 171, calorie: 640 };
      await service.cercaProposte(ora);
      await service.importa(service.proposte()[0]);
      const v = service.voci()[0];
      expect(v).toEqual(jasmine.objectContaining({
        inizio: new Date(sessione.inizio).toISOString(), durataMin: 80, nota: 'Dal Fitbit',
        salute: { fcMedia: 128, fcMax: 171, calorie: 640 }, collegamento: { id: 'watch-1', origine: 'esterna' },
      }));
      expect(service.proposte()).toEqual([]);
      await service.cercaProposte(ora);
      expect(service.proposte()).toEqual([]);
    });

    it('propone di unire la sessione all\'allenamento sovrapposto e mantiene la nota', async () => {
      await collega();
      const id = (await service.aggiungi(dati('2026-12-09T19:00')))!;
      gateway.esterne = [sessione];
      gateway.dati = { fcMedia: 128 };
      await service.cercaProposte(ora);
      expect(service.proposte()[0].unisciCon?.id).toBe(id);
      await service.importa(service.proposte()[0]);
      expect(service.voci().length).toBe(1);
      expect(service.voce(id)!.salute).toEqual({ fcMedia: 128 });
      expect(service.voce(id)!.nota).toBe('Lavoro su uchi-mata');
    });

    it('le sessioni scritte dall\'app non vengono riproposte', async () => {
      await collega();
      const id = (await service.aggiungi(dati('2026-12-09T19:00')))!;
      gateway.esterne = [{ ...sessione, id: service.voce(id)!.collegamento!.id }];
      await service.cercaProposte(ora);
      expect(service.proposte()).toEqual([]);
    });

    it('"Ignora" non la ripropone più', async () => {
      await collega();
      gateway.esterne = [sessione];
      await service.cercaProposte(ora);
      await service.ignora(service.proposte()[0]);
      expect(service.proposte()).toEqual([]);
      const ricaricato = TestBed.runInInjectionContext(() => new DiarioService());
      await ricaricato.load();
      await ricaricato.cercaProposte(ora);
      expect(ricaricato.proposte()).toEqual([]);
    });
  });
});
