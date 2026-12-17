import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, ValidationErrors } from '@angular/forms';
import { switchMap } from 'rxjs';

const MESSAGES: Record<string, (e: Record<string, number>) => string> = {
  required: () => 'Champ obligatoire.',
  email: () => 'Adresse email invalide.',
  minlength: (e) => `Au moins ${e['requiredLength']} caractères.`,
  maxlength: (e) => `Au plus ${e['requiredLength']} caractères.`,
  min: (e) => `Doit être supérieur ou égal à ${e['min']}.`,
  max: (e) => `Doit être inférieur ou égal à ${e['max']}.`,
  pattern: () => 'Format invalide.',
};

function firstMessage(errors: ValidationErrors | null): string | null {
  if (!errors) return null;
  const [key, detail] = Object.entries(errors)[0];
  return MESSAGES[key]?.(detail as Record<string, number>) ?? 'Valeur invalide.';
}

/** Shows the first validation error of a control once it was touched. */
@Component({
  selector: 'app-field-error',
  template: `@if (message(); as m) {
    <div class="text-danger small mt-1">{{ m }}</div>
  }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldError {
  readonly control = input.required<AbstractControl>();

  // form controls are not signals: re-evaluate on every control event (touched, value, status)
  private readonly tick = toSignal(toObservable(this.control).pipe(switchMap((c) => c.events)));

  protected readonly message = computed(() => {
    this.tick();
    const c = this.control();
    return c.touched || c.dirty ? firstMessage(c.errors) : null;
  });
}
