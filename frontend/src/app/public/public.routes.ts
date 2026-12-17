import { Routes } from '@angular/router';
import { accountGuard } from '@core/auth/auth.guards';

/** Children of the public layout (navbar + footer). */
export const PUBLIC_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Youmee – Location de voitures',
    loadComponent: () => import('./pages/home/home').then((m) => m.Home),
  },
  {
    path: 'cars',
    title: 'Voitures – Youmee',
    loadComponent: () => import('./pages/car-list/car-list').then((m) => m.CarList),
  },
  {
    path: 'cars/:slug',
    title: 'Voiture – Youmee',
    loadComponent: () => import('./pages/car-detail/car-detail').then((m) => m.CarDetail),
  },
  {
    path: 'about',
    title: 'À propos – Youmee',
    loadComponent: () => import('./pages/about/about').then((m) => m.About),
  },
  {
    path: 'contact',
    title: 'Contact – Youmee',
    loadComponent: () => import('./pages/contact/contact').then((m) => m.Contact),
  },
  {
    path: 'account',
    canActivate: [accountGuard],
    loadChildren: () => import('./account/account.routes').then((m) => m.ACCOUNT_ROUTES),
  },
  { path: '**', redirectTo: '' },
];
