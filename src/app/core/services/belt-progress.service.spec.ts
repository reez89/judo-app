import { TestBed } from '@angular/core/testing';
import { BeltProgressService } from './belt-progress.service';
import { StorageService } from './storage.service';
import { BeltGrade } from '../models/belt-grade.model';

class FakeStorage {
  store = new Map<string, string>();
  async get(key: string) { return this.store.get(key) ?? null; }
  async set(key: string, value: string) { this.store.set(key, value); }
}

const kyu4: BeltGrade = {
  id: 'kyu-4', order: 3, gradeLabel: '4° Kyu', beltColor: 'arancione',
  disclaimer: '', sources: [],
  sections: [{ id: 's1', title: 'Gokyo', techniqueIds: ['a', 'b', 'c', 'd'] }]
};

describe('BeltProgressService', () => {
  let service: BeltProgressService;
  let storage: FakeStorage;

  beforeEach(() => {
    storage = new FakeStorage();
    TestBed.configureTestingModule({
      providers: [BeltProgressService, { provide: StorageService, useValue: storage }]
    });
    service = TestBed.inject(BeltProgressService);
  });

  it('parte senza cintura attuale e nessuna tecnica studiata', () => {
    expect(service.currentGradeId()).toBeNull();
    expect(service.studiedTechniqueIds()).toEqual([]);
  });

  it('setCurrentGrade imposta e persiste la cintura attuale', async () => {
    await service.setCurrentGrade('kyu-4');
    expect(service.currentGradeId()).toBe('kyu-4');
    expect(await storage.get('belt-current-grade')).toBe('kyu-4');
  });

  it('toggleStudied aggiunge e rimuove, persistendo', async () => {
    await service.toggleStudied('osoto-gari');
    expect(service.isStudied('osoto-gari')).toBeTrue();
    expect(await storage.get('belt-studied-techniques')).toBe(JSON.stringify(['osoto-gari']));
    await service.toggleStudied('osoto-gari');
    expect(service.isStudied('osoto-gari')).toBeFalse();
  });

  it('load ripristina cintura attuale e tecniche studiate dallo storage', async () => {
    await storage.set('belt-current-grade', 'kyu-3');
    await storage.set('belt-studied-techniques', JSON.stringify(['seoi-nage']));
    await service.load();
    expect(service.currentGradeId()).toBe('kyu-3');
    expect(service.isStudied('seoi-nage')).toBeTrue();
  });

  it('load con tecniche studiate corrotte non fallisce e mantiene la cintura', async () => {
    await storage.set('belt-current-grade', 'kyu-3');
    await storage.set('belt-studied-techniques', 'non-json');
    await expectAsync(service.load()).toBeResolved();
    expect(service.currentGradeId()).toBe('kyu-3');
    expect(service.studiedTechniqueIds()).toEqual([]);
  });

  it('toggleStudied con salvataggio fallito non rifiuta e ripristina lo stato', async () => {
    spyOn(console, 'error');
    spyOn(storage, 'set').and.rejectWith(new Error('boom'));
    await expectAsync(service.toggleStudied('osoto-gari')).toBeResolved();
    expect(service.isStudied('osoto-gari')).toBeFalse();
  });

  it('setCurrentGrade con salvataggio fallito non rifiuta e ripristina la cintura precedente', async () => {
    await service.setCurrentGrade('kyu-5');
    spyOn(console, 'error');
    spyOn(storage, 'set').and.rejectWith(new Error('boom'));
    await expectAsync(service.setCurrentGrade('kyu-4')).toBeResolved();
    expect(service.currentGradeId()).toBe('kyu-5');
  });

  it('statusFor: earned per order minore, current per order uguale, upcoming per order maggiore', async () => {
    await service.setCurrentGrade('kyu-4'); // order 3
    const earned: BeltGrade = { ...kyu4, id: 'kyu-5', order: 2 };
    const current: BeltGrade = { ...kyu4, id: 'kyu-4', order: 3 };
    const upcoming: BeltGrade = { ...kyu4, id: 'kyu-3', order: 4 };
    const allGrades = [earned, current, upcoming];
    expect(service.statusFor(earned, allGrades)).toBe('earned');
    expect(service.statusFor(current, allGrades)).toBe('current');
    expect(service.statusFor(upcoming, allGrades)).toBe('upcoming');
  });

  it('statusFor: tutti upcoming se nessuna cintura attuale è impostata', () => {
    expect(service.statusFor(kyu4, [kyu4])).toBe('upcoming');
  });

  it('progressFor e nextToStudy seguono le tecniche studiate', async () => {
    expect(service.progressFor(kyu4)).toEqual({ done: 0, total: 4 });
    expect(service.nextToStudy(kyu4)).toBe('a');
    await service.toggleStudied('a');
    expect(service.progressFor(kyu4)).toEqual({ done: 1, total: 4 });
    expect(service.nextToStudy(kyu4)).toBe('b');
  });

  it('techniqueIdsFor elimina i duplicati tra sezioni', () => {
    const g: BeltGrade = { ...kyu4, sections: [
      { id: 's1', title: 'A', techniqueIds: ['a', 'b'] },
      { id: 's2', title: 'B', techniqueIds: ['b', 'c'] },
      { id: 's3', title: 'C', items: ['testo'] }
    ] };
    expect(service.techniqueIdsFor(g)).toEqual(['a', 'b', 'c']);
  });

  it('nextGrade restituisce il grado successivo a quello attuale', async () => {
    const g5: BeltGrade = { ...kyu4, id: 'kyu-5', order: 2 };
    const g4: BeltGrade = { ...kyu4, id: 'kyu-4', order: 3 };
    expect(service.nextGrade([g5, g4])).toBeUndefined();
    await service.setCurrentGrade('kyu-5');
    expect(service.nextGrade([g5, g4])?.id).toBe('kyu-4');
    await service.setCurrentGrade('kyu-4');
    expect(service.nextGrade([g5, g4])).toBeUndefined();
  });

  it('completionFor: 0% senza tecniche studiate, 50% con metà, 100% con tutte', async () => {
    expect(service.completionFor(kyu4)).toBe(0);
    await service.toggleStudied('a');
    await service.toggleStudied('b');
    expect(service.completionFor(kyu4)).toBe(50);
    await service.toggleStudied('c');
    await service.toggleStudied('d');
    expect(service.completionFor(kyu4)).toBe(100);
  });
});
