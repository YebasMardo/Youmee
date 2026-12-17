import { Routes } from '@angular/router';
import { authPagesOnly } from '@core/auth/auth.guards';
import { themeGuard } from '@core/theme/theme.guard';

export const routes: Routes = [
  {
    path: 'admin',
    canActivate: [themeGuard('admin')],
    loadChildren: () => import('./admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
  {
    path: '',
    canActivate: [themeGuard('site')],
    children: [
      // login / register first: their own layout (no navbar / footer); other URLs fall through
      {
        path: '',
        canMatch: [authPagesOnly],
        loadChildren: () => import('./public/auth.routes').then((m) => m.AUTH_ROUTES),
      },
      {
        path: '',
        loadComponent: () =>
          import('./public/layout/public-layout/public-layout').then((m) => m.PublicLayout),
        loadChildren: () => import('./public/public.routes').then((m) => m.PUBLIC_ROUTES),
      },
    ],
  },
];
