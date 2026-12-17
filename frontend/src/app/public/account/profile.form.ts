import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { AuthUser } from '@core/auth/auth.models';
import { ProfilePatch } from './data-access/account.api';

const PHONE = /^\+?[\d\s-]{8,20}$/;

/** Form definition, kept out of the component. */
export function createProfileForm(fb: NonNullableFormBuilder) {
  return fb.group({
    firstName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    phone: ['', [Validators.pattern(PHONE)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    currentPassword: [''], // only asked when the email changes
  });
}

export type ProfileFormValue = ReturnType<ReturnType<typeof createProfileForm>['getRawValue']>;

export function userToFormValue(user: AuthUser): ProfileFormValue {
  return {
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone ?? '',
    email: user.email,
    currentPassword: '',
  };
}

export const emailChanged = (value: string, user: AuthUser | null): boolean =>
  !!user && value.trim().toLowerCase() !== user.email;

/** Only what really changed is sent. */
export function toProfilePatch(v: ProfileFormValue, user: AuthUser): ProfilePatch {
  const patch: ProfilePatch = {};
  if (v.firstName.trim() !== user.firstName) patch.firstName = v.firstName.trim();
  if (v.lastName.trim() !== user.lastName) patch.lastName = v.lastName.trim();
  if (v.phone.trim() !== (user.phone ?? '')) patch.phone = v.phone.trim() || null;
  if (emailChanged(v.email, user)) {
    patch.email = v.email.trim().toLowerCase();
    patch.currentPassword = v.currentPassword;
  }
  return patch;
}
