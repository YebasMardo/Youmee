import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard, permissionGuard } from '@core/auth/auth.guards';

/** Back-office, mounted at /admin. */
export const ADMIN_ROUTES: Routes = [
  {
    path: 'login',
    title: 'Connexion – Youmee Admin',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [authGuard, adminGuard],
    loadComponent: () => import('./layout/admin-layout/admin-layout').then((m) => m.AdminLayout),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Dashboard – Youmee Admin',
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'cars',
        canActivate: [permissionGuard('cars:read-all')],
        loadChildren: () => import('./features/cars/cars.routes').then((m) => m.CARS_ROUTES),
      },
      {
        path: 'reservations',
        canActivate: [permissionGuard('reservations:read-all')],
        loadChildren: () =>
          import('./features/reservations/reservations.routes').then((m) => m.RESERVATIONS_ROUTES),
      },
      {
        path: 'messages',
        canActivate: [permissionGuard('messages:manage')],
        loadChildren: () =>
          import('./features/messages/messages.routes').then((m) => m.MESSAGES_ROUTES),
      },
      {
        path: 'users',
        canActivate: [permissionGuard('users:manage')],
        loadChildren: () => import('./features/users/users.routes').then((m) => m.USERS_ROUTES),
      },
      {
        path: 'account/password',
        title: 'Mot de passe – Youmee Admin',
        loadComponent: () =>
          import('./features/account/change-password/change-password').then(
            (m) => m.ChangePassword,
          ),
      },
      { path: '**', redirectTo: '' },
    ],
  },
];
