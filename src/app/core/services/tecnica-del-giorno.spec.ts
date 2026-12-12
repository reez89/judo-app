import { giornoLocale, tecnicaDelGiorno } from './tecnica-del-giorno';

describe('tecnicaDelGiorno', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'];

  it('è la stessa per tutto il giorno', () => {
    const mattina = tecnicaDelGiorno(new Date(2026, 11, 12, 7, 0), ids);
    const sera = tecnicaDelGiorno(new Date(2026, 11, 12, 23, 59), ids);
    expect(mattina).toBe(sera);
  });

  it('cambia da un giorno al successivo', () => {
    const oggi = tecnicaDelGiorno(new Date(2026, 11, 12), ids);
    const domani = tecnicaDelGiorno(new Date(2026, 11, 13), ids);
    expect(oggi).not.toBe(domani);
  });

  it('nel giro di n giorni propone tutte le n tecniche', () => {
    const viste = new Set(Array.from({ length: ids.length }, (_, i) => tecnicaDelGiorno(new Date(2026, 0, 1 + i), ids)));
    expect(viste.size).toBe(ids.length);
  });

  it('senza candidati restituisce undefined', () => {
    expect(tecnicaDelGiorno(new Date(), [])).toBeUndefined();
  });

  it('giornoLocale conta i giorni di calendario, non le ore', () => {
    expect(giornoLocale(new Date(2026, 11, 13, 0, 1)) - giornoLocale(new Date(2026, 11, 12, 23, 59))).toBe(1);
  });
});
