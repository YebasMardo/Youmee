import { Routes } from '@angular/router';
import { MessageListStore } from './data-access/message-list.store';

export const MESSAGES_ROUTES: Routes = [
  {
    path: '',
    providers: [MessageListStore],
    title: 'Messages – Youmee Admin',
    loadComponent: () => import('./pages/message-list/message-list').then((m) => m.MessageList),
  },
];
