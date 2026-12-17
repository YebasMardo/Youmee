import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { ACCOUNT_HOME } from '@core/auth/auth.paths';
import { AuthService } from '@core/auth/auth.service';
import { FieldError } from '@shared/ui/field-error/field-error';

@Component({
  selector: 'app-customer-login',
  imports: [ReactiveFormsModule, FieldError],
  templateUrl: './login.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerLogin {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly returnUrl = input<string | undefined>(); // ?returnUrl=... (undefined when absent)
  protected readonly target = computed(() => this.returnUrl() || ACCOUNT_HOME);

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
      .login(email, password)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe(() => void this.router.navigateByUrl(this.target()));
  }
}
