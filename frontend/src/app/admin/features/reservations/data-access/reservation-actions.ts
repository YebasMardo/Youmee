import { Injectable, inject } from '@angular/core';
import { ToastService } from '@core/notifications/toast.service';
import { succeeded } from '@shared/data-access/succeeded';
import {
  RESERVATION_STATUS_LABELS,
  Reservation,
  ReservationPatch,
  ReservationStatus,
  STATUS_ACTIONS,
} from '@shared/models/reservation.model';
import { ConfirmService } from '@shared/ui/confirm/confirm.service';
import { reservationConfirm } from '@shared/ui/confirm/reservation-confirm';
import { ReservationsApi } from './reservations.api';

/** User-facing workflows on a reservation: confirm -> call -> notify. Each returns success. */
@Injectable({ providedIn: 'root' })
export class ReservationActions {
  private readonly api = inject(ReservationsApi);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  async changeStatus(r: Reservation, status: ReservationStatus): Promise<boolean> {
    const action = STATUS_ACTIONS[status];
    const ok = await this.confirm.ask({
      title: `${action.label} la réservation`,
      message: `La réservation #${r.id} passera au statut « ${RESERVATION_STATUS_LABELS[status]} ».`,
      confirmLabel: action.label,
      tone: status === 'CANCELLED' ? 'danger' : status === 'PENDING' ? 'neutral' : 'success',
      cancelLabel: status === 'CANCELLED' ? 'Garder la réservation' : 'Retour',
      ...reservationConfirm(r),
    });
    if (!ok || !(await succeeded(this.api.update(r.id, { status })))) return false;
    this.toast.success(
      `Réservation #${r.id} : ${RESERVATION_STATUS_LABELS[status].toLowerCase()}.`,
    );
    return true;
  }

  async saveDetails(id: number, patch: ReservationPatch): Promise<boolean> {
    if (!(await succeeded(this.api.update(id, patch)))) return false;
    this.toast.success('Réservation enregistrée.');
    return true;
  }

  async remove(r: Reservation): Promise<boolean> {
    const ok = await this.confirm.ask({
      title: 'Supprimer la réservation',
      message: `Êtes-vous sûr de vouloir supprimer la réservation #${r.id} ?`,
      confirmLabel: 'Supprimer',
      ...reservationConfirm(r),
    });
    if (!ok || !(await succeeded(this.api.remove(r.id)))) return false;
    this.toast.success('Réservation supprimée.');
    return true;
  }
}
