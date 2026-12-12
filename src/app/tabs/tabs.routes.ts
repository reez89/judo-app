import { Routes } from '@angular/router';
import { TabsPage } from './tabs.page';
import { primoAvvioGuard } from '../core/services/primo-avvio.service';

export const routes: Routes = [
  {
    path: 'tabs',
    component: TabsPage,
    canActivate: [primoAvvioGuard],
    children: [
      {
        path: 'oggi',
        loadComponent: () => import('../features/oggi/oggi.page').then((m) => m.OggiPage),
      },
      {
        path: 'oggi/:id',
        loadComponent: () =>
          import('../features/tecniche/tecnica-detail.page').then((m) => m.TecnicaDetailPage),
      },
      {
        path: 'tecniche',
        loadComponent: () =>
          import('../features/tecniche/tecniche-list.page').then((m) => m.TecnicheListPage),
      },
      {
        path: 'tecniche/:id',
        loadComponent: () =>
          import('../features/tecniche/tecnica-detail.page').then((m) => m.TecnicaDetailPage),
      },
      {
        path: 'kata',
        loadComponent: () =>
          import('../features/kata/kata-list.page').then((m) => m.KataListPage),
      },
      {
        path: 'kata/:id',
        loadComponent: () =>
          import('../features/kata/kata-detail.page').then((m) => m.KataDetailPage),
      },
      {
        path: 'preferiti',
        loadComponent: () =>
          import('../features/preferiti/preferiti.page').then((m) => m.PreferitiPage),
      },
      {
        path: 'cinture',
        loadComponent: () =>
          import('../features/cinture/belt-grade-list.page').then((m) => m.BeltGradeListPage),
      },
      {
        path: 'cinture/:id',
        loadComponent: () =>
          import('../features/cinture/belt-grade-detail.page').then((m) => m.BeltGradeDetailPage),
      },
      // La scheda tecnica vive anche dentro Preferiti e Cinture: aprirla da lì
      // non cambia sezione, così "indietro" torna dove eri.
      {
        path: 'preferiti/:id',
        loadComponent: () =>
          import('../features/tecniche/tecnica-detail.page').then((m) => m.TecnicaDetailPage),
      },
      {
        path: 'cinture/:gradeId/tecnica/:id',
        loadComponent: () =>
          import('../features/tecniche/tecnica-detail.page').then((m) => m.TecnicaDetailPage),
      },
      {
        path: '',
        redirectTo: '/tabs/oggi',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: '',
    redirectTo: '/tabs/oggi',
    pathMatch: 'full',
  },
];
