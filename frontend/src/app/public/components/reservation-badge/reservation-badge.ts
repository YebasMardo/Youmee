import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RESERVATION_STATUS_LABELS, ReservationStatus } from '@shared/models/reservation.model';

const BADGE_CLASS: Record<ReservationStatus, string> = {
  PENDING: 'bg-warning text-dark',
  CONFIRMED: 'bg-success',
  CANCELLED: 'bg-danger',
  COMPLETED: 'bg-secondary',
};

/** Reservation status in the public theme (the shared StatusBadge is for the admin theme). */
@Component({
  selector: 'app-reservation-badge',
  template: `<span class="badge" [class]="badgeClass()">{{ label() }}</span>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReservationBadge {
  readonly status = input.required<ReservationStatus>();

  protected readonly badgeClass = () => BADGE_CLASS[this.status()];
  protected readonly label = () => RESERVATION_STATUS_LABELS[this.status()];
}
