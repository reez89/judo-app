import { parseStoredIdList } from './stored-id-list';

describe('parseStoredIdList', () => {
  it('restituisce lista vuota per valore assente', () => {
    expect(parseStoredIdList(null)).toEqual([]);
    expect(parseStoredIdList('')).toEqual([]);
  });

  it('legge una lista JSON di stringhe', () => {
    expect(parseStoredIdList('["a","b"]')).toEqual(['a', 'b']);
  });

  it('restituisce lista vuota per JSON corrotto', () => {
    expect(parseStoredIdList('{not json')).toEqual([]);
  });

  it('restituisce lista vuota se il JSON non è un array', () => {
    expect(parseStoredIdList('{"a":1}')).toEqual([]);
    expect(parseStoredIdList('"a"')).toEqual([]);
  });

  it('scarta gli elementi che non sono stringhe', () => {
    expect(parseStoredIdList('["a",1,null,"b"]')).toEqual(['a', 'b']);
  });
});
