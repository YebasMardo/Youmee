import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { Can } from '@shared/directives/can.directive';
import { LabelPipe } from '@shared/pipes/label.pipe';
import { MadPipe } from '@shared/pipes/money.pipe';
import {
  NEXT_STATUSES,
  RATE_TYPE_LABELS,
  Reservation,
  ReservationStatus,
  STATUS_ACTIONS,
} from '@shared/models/reservation.model';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { StatusBadge } from '@shared/ui/status-badge/status-badge';
import { ReservationActions } from '../../data-access/reservation-actions';
import { ReservationsApi } from '../../data-access/reservations.api';

@Component({
  selector: 'app-reservation-detail',
  imports: [RouterLink, DatePipe, Can, PageHeader, StatusBadge, LabelPipe, MadPipe],
  templateUrl: './reservation-detail.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReservationDetail {
  private readonly api = inject(ReservationsApi);
  private readonly actions = inject(ReservationActions);
  private readonly router = inject(Router);

  readonly id = input.required<string>();

  protected readonly rateLabels = RATE_TYPE_LABELS;
  protected readonly nextStatuses = NEXT_STATUSES;
  protected readonly statusActions = STATUS_ACTIONS;
  protected readonly reservation = rxResource({
    params: () => ({ id: Number(this.id()) }),
    stream: ({ params }) => this.api.get(params.id),
  });

  protected async changeStatus(r: Reservation, status: ReservationStatus): Promise<void> {
    if (await this.actions.changeStatus(r, status)) this.reservation.reload();
  }

  protected async remove(r: Reservation): Promise<void> {
    if (await this.actions.remove(r)) void this.router.navigateByUrl('/admin/reservations');
  }
}
