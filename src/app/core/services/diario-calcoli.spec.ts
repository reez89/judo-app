import { Allenamento } from '../models/allenamento.model';
import { parseDiario, raggruppaPerMese, riepilogoMese, statisticheTecnica, trovaSovrapposto } from './diario-calcoli';

function voce(id: string, inizio: string, extra: Partial<Allenamento> = {}): Allenamento {
  return { id, inizio: new Date(inizio).toISOString(), durataMin: 90, tipo: 'allenamento', nota: '', tecniche: [], ...extra };
}

describe('diario-calcoli', () => {
  const voci = [
    voce('a', '2026-12-09T19:00', { tecniche: ['uchi-mata', 'o-goshi'] }),
    voce('b', '2026-12-02T19:00', { tecniche: ['uchi-mata'], durataMin: 60 }),
    voce('c', '2026-11-25T19:00', { tecniche: ['uchi-mata'] }),
  ];

  it('riepilogoMese conta allenamenti, minuti e tecniche più provate del mese', () => {
    expect(riepilogoMese(voci, 2026, 11)).toEqual({
      allenamenti: 2, minuti: 150,
      tecnicheTop: [{ id: 'uchi-mata', volte: 2 }, { id: 'o-goshi', volte: 1 }],
    });
    expect(riepilogoMese(voci, 2026, 0)).toEqual({ allenamenti: 0, minuti: 0, tecnicheTop: [] });
  });

  it('statisticheTecnica dà le volte e la data più recente', () => {
    expect(statisticheTecnica(voci, 'uchi-mata')).toEqual({ volte: 3, ultima: voci[0].inizio });
    expect(statisticheTecnica(voci, 'seoi-nage')).toEqual({ volte: 0, ultima: undefined });
  });

  it('raggruppaPerMese ordina dal mese più recente', () => {
    const gruppi = raggruppaPerMese([voci[2], voci[0], voci[1]]);
    expect(gruppi.map(g => g.chiave)).toEqual(['2026-12', '2026-11']);
    expect(gruppi[0].voci.map(v => v.id)).toEqual(['a', 'b']);
  });

  describe('trovaSovrapposto', () => {
    const t = (s: string) => new Date(s).getTime();

    it('sceglie la voce con la sovrapposizione maggiore', () => {
      const lista = [voce('x', '2026-12-09T18:00', { durataMin: 70 }), voce('y', '2026-12-09T19:00')];
      expect(trovaSovrapposto(lista, t('2026-12-09T19:05'), t('2026-12-09T20:30'))?.id).toBe('y');
    });

    it('ignora voci importate, già unite o senza sovrapposizione', () => {
      const lista = [
        voce('esterna', '2026-12-09T19:00', { collegamento: { id: 'hc1', origine: 'esterna' } }),
        voce('unita', '2026-12-09T19:00', { salute: { fcMedia: 120 } }),
        voce('prima', '2026-12-09T16:00', { durataMin: 60 }),
      ];
      expect(trovaSovrapposto(lista, t('2026-12-09T19:00'), t('2026-12-09T20:00'))).toBeUndefined();
    });
  });

  describe('parseDiario', () => {
    it('ripristina un diario valido', () => {
      const v = voce('a', '2026-12-09T19:00', {
        tecniche: ['uchi-mata'], intensita: 4, salute: { fcMedia: 130, fcMax: 175, calorie: 600 },
        collegamento: { id: 'hc1', origine: 'app' }, daInviare: true,
      });
      expect(parseDiario(JSON.stringify([v]))).toEqual([v]);
    });

    it('scarta voci malformate e dati corrotti', () => {
      expect(parseDiario('{corrotto')).toEqual([]);
      expect(parseDiario(JSON.stringify({ a: 1 }))).toEqual([]);
      const lista = parseDiario(JSON.stringify([
        { id: 'ok', inizio: '2026-12-09T18:00:00.000Z', durataMin: 60, tipo: 'sconosciuto', tecniche: ['a', 3] },
        { id: 'senza-data', durataMin: 60 },
        { id: 'durata-negativa', inizio: '2026-12-09T18:00:00.000Z', durataMin: -5 },
      ]));
      expect(lista.map(v => v.id)).toEqual(['ok']);
      expect(lista[0].tipo).toBe('allenamento');
      expect(lista[0].tecniche).toEqual(['a']);
      expect(lista[0].nota).toBe('');
    });
  });
});
