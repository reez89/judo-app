import { Allenamento } from '../../core/models/allenamento.model';
import { cambiaDurata, comeUltimaVolta, fineOrario, giornoRapido, spostaDaOggi, tecnicheRecenti } from './allenamento-form';

const OGGI = new Date('2026-12-12T21:00');

function voce(p: Partial<Allenamento>): Allenamento {
  return { id: 'x', inizio: new Date('2026-12-08T19:00').toISOString(), durataMin: 90, tipo: 'allenamento', nota: '', tecniche: [], ...p };
}

describe('allenamento-form', () => {
  it('riconosce oggi, ieri o un altro giorno', () => {
    expect(giornoRapido('2026-12-12', OGGI)).toBe('oggi');
    expect(giornoRapido('2026-12-11', OGGI)).toBe('ieri');
    expect(giornoRapido('2026-12-01', OGGI)).toBe('altro');
  });

  it('calcola la data di oggi e di ieri, anche a cavallo del mese', () => {
    expect(spostaDaOggi(0, OGGI)).toBe('2026-12-12');
    expect(spostaDaOggi(-1, new Date('2026-12-01T10:00'))).toBe('2026-11-30');
  });

  it('cambia la durata di 15 minuti restando tra 15 minuti e 10 ore', () => {
    expect(cambiaDurata(90, 1)).toBe(105);
    expect(cambiaDurata(90, -1)).toBe(75);
    expect(cambiaDurata(15, -1)).toBe(15);
    expect(cambiaDurata(600, 1)).toBe(600);
    expect(cambiaDurata(70, 1)).toBe(75);
  });

  it("calcola l'ora di fine", () => {
    expect(fineOrario('2026-12-12', '19:00', 90)).toBe('20:30');
    expect(fineOrario('2026-12-12', '23:30', 60)).toBe('00:30');
    expect(fineOrario('', '19:00', 90)).toBe('');
  });

  it("propone ora e durata dell'ultimo allenamento", () => {
    const s = comeUltimaVolta([voce({ inizio: new Date('2026-12-08T19:00').toISOString(), durataMin: 90 })]);
    expect(s).toEqual({ ora: '19:00', durata: 90, testo: jasmine.stringMatching(/19:00 · 1 h 30$/) });
    expect(comeUltimaVolta([])).toBeUndefined();
  });

  it('elenca le tecniche provate di recente, senza doppioni e dalla più recente', () => {
    const voci = [voce({ tecniche: ['uchi-mata', 'o-goshi'] }), voce({ tecniche: ['o-goshi', 'seoi-nage'] })];
    expect(tecnicheRecenti(voci, 2)).toEqual(['uchi-mata', 'o-goshi']);
    expect(tecnicheRecenti(voci, 10)).toEqual(['uchi-mata', 'o-goshi', 'seoi-nage']);
  });
});
