import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { ACCOUNT_HOME } from '@core/auth/auth.paths';
import { AuthService } from '@core/auth/auth.service';
import { ToastService } from '@core/notifications/toast.service';
import { FieldError } from '@shared/ui/field-error/field-error';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, FieldError],
  templateUrl: './register.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Register {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly returnUrl = input<string | undefined>(); // ?returnUrl=... (undefined when absent)
  protected readonly target = computed(() => this.returnUrl() || ACCOUNT_HOME);

  protected readonly submitting = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    firstName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    phone: ['', [Validators.pattern(/^\+?[\d\s-]{8,20}$/)]],
    password: [
      '',
      [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[A-Z])(?=.*\d).+$/)],
    ],
  });

  protected submit(): void {
    if (this.form.invalid) return this.form.markAllAsTouched();
    this.submitting.set(true);
    const { phone, ...rest } = this.form.getRawValue();
    this.auth
      .signUp({ ...rest, email: rest.email.trim(), ...(phone.trim() && { phone: phone.trim() }) })
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe(() => {
        this.toast.success('Bienvenue ! Votre compte est créé.');
        void this.router.navigateByUrl(this.target());
      });
  }
}
