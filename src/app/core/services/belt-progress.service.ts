import { Injectable, inject, signal } from '@angular/core';
import { StorageService } from './storage.service';
import { BeltGrade } from '../models/belt-grade.model';
import { parseStoredIdList } from './stored-id-list';

const CURRENT_GRADE_KEY = 'belt-current-grade';
const STUDIED_KEY = 'belt-studied-techniques';

@Injectable({ providedIn: 'root' })
export class BeltProgressService {
  private storage = inject(StorageService);
  private grade = signal<string | null>(null);
  private studied = signal<string[]>([]);

  readonly currentGradeId = this.grade.asReadonly();
  readonly studiedTechniqueIds = this.studied.asReadonly();

  /** Non rifiuta mai: se lo storage non risponde, restano i valori iniziali. */
  async load(): Promise<void> {
    try {
      this.grade.set(await this.storage.get(CURRENT_GRADE_KEY));
      this.studied.set(parseStoredIdList(await this.storage.get(STUDIED_KEY)));
    } catch (err) {
      console.error('Impossibile caricare i progressi cintura', err);
    }
  }

  /** Non rifiuta mai: se il salvataggio fallisce, lo stato in memoria torna com'era. */
  async setCurrentGrade(id: string): Promise<void> {
    const prev = this.grade();
    this.grade.set(id);
    try {
      await this.storage.set(CURRENT_GRADE_KEY, id);
    } catch (err) {
      if (this.grade() === id) this.grade.set(prev);
      console.error('Impossibile salvare la cintura attuale', err);
    }
  }

  /** Non rifiuta mai: se il salvataggio fallisce, lo stato in memoria torna com'era. */
  async toggleStudied(techniqueId: string): Promise<void> {
    const cur = this.studied();
    const next = cur.includes(techniqueId) ? cur.filter(x => x !== techniqueId) : [...cur, techniqueId];
    this.studied.set(next);
    try {
      await this.storage.set(STUDIED_KEY, JSON.stringify(next));
    } catch (err) {
      if (this.studied() === next) this.studied.set(cur);
      console.error('Impossibile salvare le tecniche studiate', err);
    }
  }

  isStudied(techniqueId: string): boolean {
    return this.studied().includes(techniqueId);
  }

  statusFor(grade: BeltGrade, allGrades: BeltGrade[]): 'earned' | 'current' | 'upcoming' {
    const currentId = this.grade();
    if (!currentId) return 'upcoming';
    if (grade.id === currentId) return 'current';
    const currentGrade = allGrades.find(g => g.id === currentId);
    if (!currentGrade) return 'upcoming';
    return grade.order < currentGrade.order ? 'earned' : 'upcoming';
  }

  /** Id delle tecniche del programma di un grado, senza duplicati, nell'ordine delle sezioni. */
  techniqueIdsFor(grade: BeltGrade): string[] {
    const ids = grade.sections.reduce<string[]>((acc, s) => acc.concat(s.techniqueIds ?? []), []);
    return [...new Set(ids)];
  }

  progressFor(grade: BeltGrade): { done: number; total: number } {
    const ids = this.techniqueIdsFor(grade);
    return { done: ids.filter(id => this.isStudied(id)).length, total: ids.length };
  }

  completionFor(grade: BeltGrade): number {
    const { done, total } = this.progressFor(grade);
    if (total === 0) return 0;
    return Math.round((done / total) * 100);
  }

  /** Prima tecnica del programma non ancora studiata. */
  nextToStudy(grade: BeltGrade): string | undefined {
    return this.techniqueIdsFor(grade).find(id => !this.isStudied(id));
  }

  /** Il grado successivo a quello attuale; undefined se non impostato o già all'ultimo. */
  nextGrade(allGrades: BeltGrade[]): BeltGrade | undefined {
    const current = allGrades.find(g => g.id === this.grade());
    if (!current) return undefined;
    return allGrades.find(g => g.order === current.order + 1);
  }
}
