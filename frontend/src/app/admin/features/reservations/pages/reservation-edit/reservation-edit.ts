import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FieldError } from '@shared/ui/field-error/field-error';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { ReservationActions } from '../../data-access/reservation-actions';
import { ReservationsApi } from '../../data-access/reservations.api';

/** Admin edits logistics only: dates and price never change after booking. */
@Component({
  selector: 'app-reservation-edit',
  imports: [ReactiveFormsModule, RouterLink, PageHeader, FieldError],
  templateUrl: './reservation-edit.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReservationEdit {
  private readonly api = inject(ReservationsApi);
  private readonly actions = inject(ReservationActions);
  private readonly router = inject(Router);

  readonly id = input.required<string>();

  protected readonly saving = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    deliveryLocation: [
      '',
      [Validators.required, Validators.minLength(2), Validators.maxLength(255)],
    ],
    notes: ['', [Validators.maxLength(2000)]],
  });

  protected readonly reservation = rxResource({
    params: () => ({ id: Number(this.id()) }),
    stream: ({ params }) => this.api.get(params.id),
  });

  constructor() {
    effect(() => {
      const r = this.reservation.value();
      if (r) this.form.reset({ deliveryLocation: r.deliveryLocation, notes: r.notes ?? '' });
    });
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid) return this.form.markAllAsTouched();
    this.saving.set(true);
    const { deliveryLocation, notes } = this.form.getRawValue();
    const ok = await this.actions.saveDetails(Number(this.id()), {
      deliveryLocation: deliveryLocation.trim(),
      notes: notes.trim() || null,
    });
    this.saving.set(false);
    if (ok) void this.router.navigate(['/admin/reservations', this.id()]);
  }
}
