import { Routes } from '@angular/router';
import { UserListStore } from './data-access/user-list.store';

export const USERS_ROUTES: Routes = [
  {
    path: '',
    providers: [UserListStore],
    children: [
      {
        path: '',
        title: 'Utilisateurs – Youmee Admin',
        loadComponent: () => import('./pages/user-list/user-list').then((m) => m.UserList),
      },
      {
        path: ':id/edit',
        title: 'Modifier l’utilisateur – Youmee Admin',
        loadComponent: () => import('./pages/user-edit/user-edit').then((m) => m.UserEdit),
      },
    ],
  },
];
