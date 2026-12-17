import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Can } from '@shared/directives/can.directive';
import { FileUrlPipe } from '@shared/pipes/file-url.pipe';
import { LabelPipe } from '@shared/pipes/label.pipe';
import { MadPipe } from '@shared/pipes/money.pipe';
import { PrimaryImagePipe } from '@shared/pipes/primary-image.pipe';
import {
  NEXT_STATUSES,
  RATE_TYPE_LABELS,
  RESERVATION_STATUSES,
  RESERVATION_STATUS_LABELS,
  STATUS_ACTIONS,
} from '@shared/models/reservation.model';
import { EmptyRow } from '@shared/ui/empty-row/empty-row';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Pagination } from '@shared/ui/pagination/pagination';
import { StatusBadge } from '@shared/ui/status-badge/status-badge';
import { ReservationListStore } from '../../data-access/reservation-list.store';

@Component({
  selector: 'app-reservation-list',
  imports: [
    RouterLink,
    DatePipe,
    Can,
    PageHeader,
    Pagination,
    EmptyRow,
    StatusBadge,
    LabelPipe,
    MadPipe,
    FileUrlPipe,
    PrimaryImagePipe,
  ],
  templateUrl: './reservation-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReservationList {
  protected readonly store = inject(ReservationListStore);
  protected readonly statuses = RESERVATION_STATUSES;
  protected readonly statusLabels = RESERVATION_STATUS_LABELS;
  protected readonly rateLabels = RATE_TYPE_LABELS;
  protected readonly nextStatuses = NEXT_STATUSES;
  protected readonly actions = STATUS_ACTIONS;
}
