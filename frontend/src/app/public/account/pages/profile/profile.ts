import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { map } from 'rxjs';
import { AuthService } from '@core/auth/auth.service';
import { ToastService } from '@core/notifications/toast.service';
import { FieldError } from '@shared/ui/field-error/field-error';
import { AccountActions } from '../../data-access/account-actions';
import {
  createProfileForm,
  emailChanged,
  toProfilePatch,
  userToFormValue,
} from '../../profile.form';

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule, FieldError],
  templateUrl: './profile.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Profile {
  private readonly auth = inject(AuthService);
  private readonly actions = inject(AccountActions);
  private readonly toast = inject(ToastService);

  protected readonly saving = signal(false);
  protected readonly form = createProfileForm(inject(NonNullableFormBuilder));

  /** The password is only asked when the email address is being changed. */
  protected readonly askPassword = toSignal(
    this.form.controls.email.valueChanges.pipe(map((v) => emailChanged(v, this.auth.user()))),
    { initialValue: false },
  );

  constructor() {
    effect(() => {
      const user = this.auth.user();
      if (user) this.form.reset(userToFormValue(user));
    });
    effect(() => {
      const password = this.form.controls.currentPassword;
      password.setValidators(this.askPassword() ? [Validators.required] : []);
      password.updateValueAndValidity();
    });
  }

  protected async submit(): Promise<void> {
    const user = this.auth.user();
    if (!user) return;
    if (this.form.invalid) return this.form.markAllAsTouched();
    const patch = toProfilePatch(this.form.getRawValue(), user);
    if (!Object.keys(patch).length) return this.toast.success('Aucune modification.');
    this.saving.set(true);
    await this.actions.saveProfile(patch);
    this.saving.set(false);
  }
}
