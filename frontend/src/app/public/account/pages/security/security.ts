import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FieldError } from '@shared/ui/field-error/field-error';
import { AccountActions } from '../../data-access/account-actions';

@Component({
  selector: 'app-security',
  imports: [ReactiveFormsModule, FieldError],
  templateUrl: './security.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Security {
  protected readonly actions = inject(AccountActions);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly busy = signal(false);

  protected readonly passwordForm = this.fb.group({
    currentPassword: ['', [Validators.required]],
    newPassword: [
      '',
      [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[A-Z])(?=.*\d).+$/)],
    ],
  });

  protected readonly deleteForm = this.fb.group({
    password: ['', [Validators.required]],
  });

  protected async changePassword(): Promise<void> {
    if (this.passwordForm.invalid) return this.passwordForm.markAllAsTouched();
    const { currentPassword, newPassword } = this.passwordForm.getRawValue();
    this.busy.set(true);
    await this.actions.changePassword(currentPassword, newPassword);
    this.busy.set(false);
  }

  protected async deleteAccount(): Promise<void> {
    if (this.deleteForm.invalid) return this.deleteForm.markAllAsTouched();
    this.busy.set(true);
    await this.actions.deleteAccount(this.deleteForm.getRawValue().password);
    this.busy.set(false);
  }
}
