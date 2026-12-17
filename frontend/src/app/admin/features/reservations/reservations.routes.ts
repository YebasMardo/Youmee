import { Routes } from '@angular/router';
import { permissionGuard } from '@core/auth/auth.guards';
import { ReservationListStore } from './data-access/reservation-list.store';

export const RESERVATIONS_ROUTES: Routes = [
  {
    path: '',
    providers: [ReservationListStore],
    children: [
      {
        path: '',
        title: 'Réservations – Youmee Admin',
        loadComponent: () =>
          import('./pages/reservation-list/reservation-list').then((m) => m.ReservationList),
      },
      {
        path: ':id',
        title: 'Réservation – Youmee Admin',
        loadComponent: () =>
          import('./pages/reservation-detail/reservation-detail').then((m) => m.ReservationDetail),
      },
      {
        path: ':id/edit',
        title: 'Modifier la réservation – Youmee Admin',
        canActivate: [permissionGuard('reservations:update')],
        loadComponent: () =>
          import('./pages/reservation-edit/reservation-edit').then((m) => m.ReservationEdit),
      },
    ],
  },
];
