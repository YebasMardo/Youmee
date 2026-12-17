import { Routes } from '@angular/router';
import { visitorGuard } from '@core/auth/auth.guards';
import type { AuthSwitch } from './layout/auth-layout/auth-layout';

/** Login and register: their own layout, no navbar / footer (mounted with `authPagesOnly`). */
export const AUTH_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./layout/auth-layout/auth-layout').then((m) => m.AuthLayout),
    children: [
      {
        path: 'login',
        title: 'Connexion – Youmee',
        canActivate: [visitorGuard],
        data: {
          switch: {
            question: 'Pas encore de compte ?',
            label: 'S’inscrire',
            link: '/register',
          } satisfies AuthSwitch,
        },
        loadComponent: () => import('./pages/login/login').then((m) => m.CustomerLogin),
      },
      {
        path: 'register',
        title: 'Créer un compte – Youmee',
        canActivate: [visitorGuard],
        data: {
          switch: {
            question: 'Déjà un compte ?',
            label: 'Se connecter',
            link: '/login',
          } satisfies AuthSwitch,
        },
        loadComponent: () => import('./pages/register/register').then((m) => m.Register),
      },
    ],
  },
];
