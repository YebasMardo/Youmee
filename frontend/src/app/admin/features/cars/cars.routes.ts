import { Routes } from '@angular/router';
import { permissionGuard } from '@core/auth/auth.guards';
import { CarListStore } from './data-access/car-list.store';

export const CARS_ROUTES: Routes = [
  {
    path: '',
    providers: [CarListStore], // list filters survive list -> detail -> back
    children: [
      {
        path: '',
        title: 'Voitures – Youmee Admin',
        loadComponent: () => import('./pages/car-list/car-list').then((m) => m.CarList),
      },
      {
        path: 'new',
        title: 'Nouvelle voiture – Youmee Admin',
        canActivate: [permissionGuard('cars:create')],
        loadComponent: () => import('./pages/car-form/car-form').then((m) => m.CarForm),
      },
      {
        path: ':id',
        title: 'Voiture – Youmee Admin',
        loadComponent: () => import('./pages/car-detail/car-detail').then((m) => m.CarDetail),
      },
      {
        path: ':id/edit',
        title: 'Modifier la voiture – Youmee Admin',
        canActivate: [permissionGuard('cars:update')],
        loadComponent: () => import('./pages/car-form/car-form').then((m) => m.CarForm),
      },
    ],
  },
];
