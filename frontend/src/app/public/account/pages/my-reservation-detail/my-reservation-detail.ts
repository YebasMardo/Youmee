import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { RATE_TYPE_LABELS, Reservation } from '@shared/models/reservation.model';
import { LabelPipe } from '@shared/pipes/label.pipe';
import { MadPipe } from '@shared/pipes/money.pipe';
import { ConfirmService } from '@shared/ui/confirm/confirm.service';
import { reservationConfirm } from '@shared/ui/confirm/reservation-confirm';
import { FieldError } from '@shared/ui/field-error/field-error';
import { ReservationBadge } from '../../../components/reservation-badge/reservation-badge';
import { MyReservationActions, isUpcoming } from '../../data-access/my-reservation-actions';
import { MyReservationsApi } from '../../data-access/my-reservations.api';
import { MyReservationsStore } from '../../data-access/my-reservations.store';
import { reservationImage } from '../../reservation-view';

const POLL_MS = 2000;
const MAX_POLLS = 8;

@Component({
  selector: 'app-my-reservation-detail',
  imports: [
    RouterLink,
    DatePipe,
    ReactiveFormsModule,
    ReservationBadge,
    FieldError,
    LabelPipe,
    MadPipe,
  ],
  templateUrl: './my-reservation-detail.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyReservationDetail {
  private readonly api = inject(MyReservationsApi);
  private readonly actions = inject(MyReservationActions);
  private readonly list = inject(MyReservationsStore);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);

  readonly id = input.required<string>();
  /** `?payment=success|cancelled`: where Stripe sent the customer back. */
  readonly payment = input<string>();

  protected readonly rateLabels = RATE_TYPE_LABELS;
  protected readonly isUpcoming = isUpcoming;
  protected readonly image = reservationImage;
  protected readonly saving = signal(false);
  protected readonly paying = signal(false);
  private polls = 0;
  private synced = false;
  private celebrated = false;

  protected readonly reservation = rxResource({
    params: () => ({ id: Number(this.id()) }),
    stream: ({ params }) => this.api.get(params.id),
  });

  protected readonly form = inject(NonNullableFormBuilder).group({
    deliveryLocation: [
      '',
      [Validators.required, Validators.minLength(2), Validators.maxLength(255)],
    ],
    notes: ['', [Validators.maxLength(2000)]],
  });

  constructor() {
    // The webhook confirms the booking a moment after the redirect: wait for it.
    const destroyRef = inject(DestroyRef);
    effect(() => {
      const r = this.reservation.value();
      if (this.payment() !== 'success' || r?.status !== 'PENDING' || this.polls >= MAX_POLLS)
        return;
      this.polls++;
      const timer = setTimeout(() => this.reservation.reload(), POLL_MS);
      destroyRef.onDestroy(() => clearTimeout(timer));
    });

    // Back from Stripe: ask Stripe directly (the API confirms the booking), no need to wait for the webhook.
    effect(() => {
      if (this.payment() !== 'success' || this.synced) return;
      this.synced = true;
      this.api
        .syncPayment(Number(this.id()))
        .pipe(catchError(() => of(null)))
        .subscribe(() => this.refresh());
    });

    // Paid: celebrate once, then drop ?payment=success so a refresh does not replay it.
    effect(() => {
      const r = this.reservation.value();
      if (this.payment() !== 'success' || r?.status !== 'CONFIRMED' || this.celebrated) return;
      this.celebrated = true;
      void this.celebrate(r);
    });

    effect(() => {
      const r = this.reservation.value();
      if (r) this.form.reset({ deliveryLocation: r.deliveryLocation, notes: r.notes ?? '' });
    });
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) return this.form.markAllAsTouched();
    this.saving.set(true);
    const { deliveryLocation, notes } = this.form.getRawValue();
    const ok = await this.actions.saveDetails(Number(this.id()), {
      deliveryLocation: deliveryLocation.trim(),
      notes: notes.trim() || null,
    });
    this.saving.set(false);
    if (ok) this.refresh();
  }

  /** Still unpaid and the car is still held for this customer. */
  protected awaitingPayment(r: Reservation): boolean {
    return (
      r.status === 'PENDING' && !!r.holdExpiresAt && new Date(r.holdExpiresAt).getTime() > Date.now()
    );
  }

  protected async pay(r: Reservation): Promise<void> {
    this.paying.set(true);
    await this.actions.pay(r);
    this.paying.set(false); // only reached if the redirect did not happen
  }

  protected async cancel(): Promise<void> {
    const r = this.reservation.value();
    if (r && (await this.actions.cancel(r))) this.refresh();
  }

  private async celebrate(r: Reservation): Promise<void> {
    await this.confirm.ask({
      tone: 'success',
      title: 'Paiement réussi',
      message: `Votre réservation #${r.id} est confirmée. Un email de confirmation vous a été envoyé.`,
      confirmLabel: 'Parfait',
      cancelLabel: 'Fermer',
      ...reservationConfirm(r),
    });
    void this.router.navigate([], {
      queryParams: { payment: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  private refresh(): void {
    this.reservation.reload();
    this.list.reload(); // the list page shows the same reservation
  }
}
