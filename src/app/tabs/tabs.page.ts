import { Component, EnvironmentInjector, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { sunnyOutline, bodyOutline, albumsOutline, journalOutline, ribbonOutline } from 'ionicons/icons';

/** Le schede di dettaglio (es. /tabs/tecniche/osoto-gari) nascondono la barra delle sezioni. */
export function isDetailUrl(url: string): boolean {
  return /^\/tabs\/[^/?#]+\/[^/?#]+/.test(url);
}

@Component({
  selector: 'app-tabs',
  templateUrl: 'tabs.page.html',
  styleUrls: ['tabs.page.scss'],
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel],
})
export class TabsPage {
  public environmentInjector = inject(EnvironmentInjector);
  private router = inject(Router);

  private url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map(e => e.urlAfterRedirects)
    ),
    { initialValue: this.router.url }
  );

  readonly hideTabBar = computed(() => isDetailUrl(this.url()));

  constructor() {
    addIcons({ 'sunny-outline': sunnyOutline, 'body-outline': bodyOutline, 'albums-outline': albumsOutline, 'journal-outline': journalOutline, 'ribbon-outline': ribbonOutline });
  }
}
