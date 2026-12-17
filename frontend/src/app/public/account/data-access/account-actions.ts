import { Injectable, inject } from '@angular/core';
import { ACCOUNT_HOME } from '@core/auth/auth.paths';
import { AuthService } from '@core/auth/auth.service';
import { ToastService } from '@core/notifications/toast.service';
import { succeeded } from '@shared/data-access/succeeded';
import { ConfirmService } from '@shared/ui/confirm/confirm.service';
import { AccountApi, ProfilePatch } from './account.api';

/** Customer account workflows. Each returns true when it worked. */
@Injectable({ providedIn: 'root' })
export class AccountActions {
  private readonly api = inject(AccountApi);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  async saveProfile(patch: ProfilePatch): Promise<boolean> {
    return new Promise((resolve) =>
      this.api.updateProfile(patch).subscribe({
        next: (user) => {
          this.auth.setUser(user); // header and pages see the new name at once
          this.toast.success('Profil mis à jour.');
          resolve(true);
        },
        complete: () => resolve(false), // the error interceptor ended the stream empty
      }),
    );
  }

  /** The API revokes every session after a password change: sign in again. */
  async changePassword(current: string, next: string): Promise<boolean> {
    if (!(await succeeded(this.api.changePassword(current, next)))) return false;
    this.toast.success('Mot de passe modifié. Reconnectez-vous.');
    this.auth.expire(ACCOUNT_HOME);
    return true;
  }

  async logoutEverywhere(): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Se déconnecter partout',
      message: 'Tous vos appareils seront déconnectés, y compris celui-ci.',
      confirmLabel: 'Tout déconnecter',
    });
    if (!ok || !(await succeeded(this.api.logoutAll()))) return;
    this.toast.success('Vous êtes déconnecté de tous vos appareils.');
    this.auth.leave('/');
  }

  /** Irreversible: the form already asked for the password, we still ask once more. */
  async deleteAccount(password: string): Promise<boolean> {
    const ok = await this.confirm.ask({
      title: 'Supprimer mon compte',
      message:
        'Votre compte sera supprimé définitivement. Votre historique de réservations est conservé de façon anonyme.',
      confirmLabel: 'Supprimer mon compte',
    });
    if (!ok || !(await succeeded(this.api.deleteAccount(password)))) return false;
    this.toast.success('Votre compte a été supprimé.');
    this.auth.leave('/');
    return true;
  }
}
