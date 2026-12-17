import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RESERVATION_STATUS_LABELS, ReservationStatus } from '../../models/reservation.model';

const BADGE_CLASS: Record<ReservationStatus, string> = {
  PENDING: 'bg-info-transparent',
  CONFIRMED: 'bg-success-transparent',
  CANCELLED: 'bg-danger-transparent',
  COMPLETED: 'bg-secondary-transparent',
};

@Component({
  selector: 'app-status-badge',
  template: `<span class="badge badge-md d-inline-flex align-items-center" [class]="badgeClass()">
    <i class="ti ti-circle-filled fs-6 me-2"></i>{{ label() }}
  </span>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusBadge {
  readonly status = input.required<ReservationStatus>();

  protected badgeClass = () => BADGE_CLASS[this.status()];
  protected label = () => RESERVATION_STATUS_LABELS[this.status()];
}
