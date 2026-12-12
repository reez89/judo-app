import { Injectable, inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { StorageService } from './storage.service';

const KEY = 'primo-avvio-completato';
/** Chi aveva già scelto una cintura usava l'app prima del benvenuto: non va rimandato lì. */
const CINTURA_KEY = 'belt-current-grade';

@Injectable({ providedIn: 'root' })
export class PrimoAvvioService {
  private storage = inject(StorageService);

  /** Non rifiuta mai: se lo storage non risponde, l'app si apre normalmente. */
  async completato(): Promise<boolean> {
    try {
      if ((await this.storage.get(KEY)) === '1') return true;
      return (await this.storage.get(CINTURA_KEY)) !== null;
    } catch (err) {
      console.error('Impossibile leggere lo stato del primo avvio', err);
      return true;
    }
  }

  async completa(): Promise<void> {
    try {
      await this.storage.set(KEY, '1');
    } catch (err) {
      console.error('Impossibile salvare lo stato del primo avvio', err);
    }
  }
}

/** Al primo avvio porta al benvenuto invece che dentro le sezioni. */
export const primoAvvioGuard: CanActivateFn = async (): Promise<boolean | UrlTree> => {
  const router = inject(Router);
  const fatto = await inject(PrimoAvvioService).completato();
  return fatto ? true : router.parseUrl('/benvenuto');
};
