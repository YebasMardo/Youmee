import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { ADMIN_HOME } from '@core/auth/auth.paths';
import { AuthService } from '@core/auth/auth.service';
import { FieldError } from '@shared/ui/field-error/field-error';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, FieldError],
  templateUrl: './login.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly returnUrl = input<string | undefined>();

  protected readonly submitting = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  protected submit(): void {
    if (this.form.invalid) return this.form.markAllAsTouched();
    this.submitting.set(true);
    const { email, password } = this.form.getRawValue();
    this.auth
      .adminLogin(email, password)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe(() => void this.router.navigateByUrl(this.returnUrl() || ADMIN_HOME));
  }
}
