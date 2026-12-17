import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ADMIN_HOME } from '@core/auth/auth.paths';
import { AuthService } from '@core/auth/auth.service';
import { API_URL } from '@core/config/api.config';
import { ToastService } from '@core/notifications/toast.service';
import { FieldError } from '@shared/ui/field-error/field-error';
import { PageHeader } from '@shared/ui/page-header/page-header';

@Component({
  selector: 'app-change-password',
  imports: [ReactiveFormsModule, PageHeader, FieldError],
  templateUrl: './change-password.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChangePassword {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly submitting = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    currentPassword: ['', [Validators.required]],
    newPassword: [
      '',
      [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[A-Z])(?=.*\d).+$/)],
    ],
  });

  protected submit(): void {
    if (this.form.invalid) return this.form.markAllAsTouched();
    this.submitting.set(true);
    this.http
      .patch<void>(`${API_URL}/auth/password`, this.form.getRawValue())
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe(() => {
        // the API revoked every session: sign in again with the new password
        this.toast.success('Mot de passe modifié. Reconnectez-vous.');
        this.auth.expire(ADMIN_HOME);
      });
  }
}
