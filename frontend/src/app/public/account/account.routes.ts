import { Routes } from '@angular/router';
import { MyReservationsStore } from './data-access/my-reservations.store';

/** Customer area, mounted at /account (guarded by `accountGuard` in public.routes). */
export const ACCOUNT_ROUTES: Routes = [
  {
    path: '',
    providers: [MyReservationsStore], // the list survives list -> detail -> back
    loadComponent: () => import('./pages/account-shell/account-shell').then((m) => m.AccountShell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'reservations' },
      {
        path: 'reservations',
        title: 'Mes réservations – Youmee',
        loadComponent: () =>
          import('./pages/my-reservations/my-reservations').then((m) => m.MyReservations),
      },
      {
        path: 'reservations/:id',
        title: 'Ma réservation – Youmee',
        loadComponent: () =>
          import('./pages/my-reservation-detail/my-reservation-detail').then(
            (m) => m.MyReservationDetail,
          ),
      },
      {
        path: 'profile',
        title: 'Mon profil – Youmee',
        loadComponent: () => import('./pages/profile/profile').then((m) => m.Profile),
      },
      {
        path: 'security',
        title: 'Sécurité – Youmee',
        loadComponent: () => import('./pages/security/security').then((m) => m.Security),
      },
    ],
  },
];
