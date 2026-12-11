import { Injectable, inject, signal } from '@angular/core';
import { StorageService } from './storage.service';
import { parseStoredIdList } from './stored-id-list';

const KEY = 'favorites';

@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private storage = inject(StorageService);
  private ids = signal<string[]>([]);
  readonly favorites = this.ids.asReadonly();

  /** Non rifiuta mai: se lo storage non risponde, i preferiti restano vuoti. */
  async load(): Promise<void> {
    try {
      this.ids.set(parseStoredIdList(await this.storage.get(KEY)));
    } catch (err) {
      console.error('Impossibile caricare i preferiti', err);
    }
  }

  isFavorite(id: string): boolean {
    return this.ids().includes(id);
  }

  /** Non rifiuta mai: se il salvataggio fallisce, lo stato in memoria torna com'era. */
  async toggle(id: string): Promise<void> {
    const cur = this.ids();
    const next = cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id];
    this.ids.set(next);
    try {
      await this.storage.set(KEY, JSON.stringify(next));
    } catch (err) {
      if (this.ids() === next) this.ids.set(cur);
      console.error('Impossibile salvare i preferiti', err);
    }
  }
}
