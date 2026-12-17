import { Injectable, inject } from '@angular/core';
import { catchError, firstValueFrom, of } from 'rxjs';
import { ToastService } from '@core/notifications/toast.service';
import { succeeded } from '@shared/data-access/succeeded';
import { BLOCKING_STATUSES, Reservation } from '@shared/models/reservation.model';
import { ConfirmService } from '@shared/ui/confirm/confirm.service';
import { reservationConfirm } from '@shared/ui/confirm/reservation-confirm';
import { MyReservationPatch, MyReservationsApi } from './my-reservations.api';

/** True while the customer may still cancel or edit (not started, not finished). */
export const isUpcoming = (r: Reservation): boolean =>
  BLOCKING_STATUSES.includes(r.status) && new Date(r.startAt).getTime() > Date.now();

/** Customer workflows on a reservation: confirm -> call -> notify. Each returns success. */
@Injectable({ providedIn: 'root' })
export class MyReservationActions {
  private readonly api = inject(MyReservationsApi);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  async cancel(r: Reservation): Promise<boolean> {
    const ok = await this.confirm.ask({
      title: 'Annuler la réservation',
      message: `Voulez-vous vraiment annuler la réservation #${r.id} ?`,
      confirmLabel: 'Annuler la réservation',
      cancelLabel: 'Garder la réservation',
      ...reservationConfirm(r),
    });
    if (!ok || !(await succeeded(this.api.cancel(r.id)))) return false;
    this.toast.success('Réservation annulée.');
    return true;
  }

  async saveDetails(id: number, patch: MyReservationPatch): Promise<boolean> {
    if (!(await succeeded(this.api.update(id, patch)))) return false;
    this.toast.success('Réservation mise à jour.');
    return true;
  }

  /** Opens the Stripe page of an unpaid reservation. */
  async pay(r: Reservation): Promise<void> {
    const res = await firstValueFrom(this.api.checkout(r.id).pipe(catchError(() => of(null))));
    if (res) window.location.assign(res.checkoutUrl);
  }
}
