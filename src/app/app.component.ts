import { Component, inject } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { FavoritesService } from './core/services/favorites.service';
import { BeltProgressService } from './core/services/belt-progress.service';
import { ThemeService } from './core/services/theme.service';
import { DiarioService } from './core/services/diario.service';
import { SaluteService } from './core/services/salute.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent {
  private favorites = inject(FavoritesService);
  private progress = inject(BeltProgressService);
  private theme = inject(ThemeService);
  private diario = inject(DiarioService);
  private salute = inject(SaluteService);

  constructor() {
    this.favorites.load();
    this.progress.load();
    this.theme.init();
    // All'avvio riproviamo a inviare a Health Connect quello che era rimasto in coda.
    Promise.all([this.diario.load(), this.salute.aggiorna()]).then(() => this.diario.invia());
  }
}
