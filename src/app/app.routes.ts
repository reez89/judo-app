import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'benvenuto',
    loadComponent: () => import('./features/benvenuto/benvenuto.page').then((m) => m.BenvenutoPage),
  },
  {
    path: 'benvenuto/cintura',
    loadComponent: () => import('./features/benvenuto/scelta-cintura.page').then((m) => m.SceltaCinturaPage),
  },
  {
    path: '',
    loadChildren: () => import('./tabs/tabs.routes').then((m) => m.routes),
  },
];
