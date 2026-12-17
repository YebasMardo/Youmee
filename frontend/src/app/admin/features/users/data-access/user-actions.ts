import { Injectable, inject } from '@angular/core';
import { ToastService } from '@core/notifications/toast.service';
import { succeeded } from '@shared/data-access/succeeded';
import { User } from '@shared/models/user.model';
import { ConfirmService } from '@shared/ui/confirm/confirm.service';
import { UserPatch, UsersApi } from './users.api';

@Injectable({ providedIn: 'root' })
export class UserActions {
  private readonly api = inject(UsersApi);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  async save(id: number, patch: UserPatch): Promise<boolean> {
    if (!(await succeeded(this.api.update(id, patch)))) return false;
    this.toast.success('Utilisateur enregistré.');
    return true;
  }

  /** Ban (or unban) an account: confirm -> call -> notify. A banned user cannot log in and loses their sessions. */
  async setBanned(user: User, banned: boolean): Promise<boolean> {
    const name = `${user.firstName} ${user.lastName}`;
    const ok = await this.confirm.ask({
      title: banned ? 'Bannir l’utilisateur' : 'Débannir l’utilisateur',
      message: banned
        ? `${name} ne pourra plus se connecter et ses sessions seront fermées.`
        : `${name} pourra de nouveau se connecter.`,
      confirmLabel: banned ? 'Bannir' : 'Débannir',
      tone: banned ? 'danger' : 'success',
    });
    if (!ok || !(await succeeded(this.api.update(user.id, { isActive: !banned })))) return false;
    this.toast.success(banned ? 'Utilisateur banni.' : 'Utilisateur débanni.');
    return true;
  }
}
