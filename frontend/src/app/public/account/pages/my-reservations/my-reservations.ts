import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RATE_TYPE_LABELS } from '@shared/models/reservation.model';
import { LabelPipe } from '@shared/pipes/label.pipe';
import { MadPipe } from '@shared/pipes/money.pipe';
import { ReservationBadge } from '../../../components/reservation-badge/reservation-badge';
import { isUpcoming } from '../../data-access/my-reservation-actions';
import { MyReservationsStore } from '../../data-access/my-reservations.store';
import { nextUpcoming, reservationImage, startsIn } from '../../reservation-view';

type Filter = 'all' | 'upcoming' | 'past';

@Component({
  selector: 'app-my-reservations',
  imports: [RouterLink, DatePipe, ReservationBadge, LabelPipe, MadPipe],
  templateUrl: './my-reservations.html',
  styleUrl: './my-reservations.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyReservations {
  protected readonly store = inject(MyReservationsStore);

  protected readonly rateLabels = RATE_TYPE_LABELS;
  protected readonly isUpcoming = isUpcoming;
  protected readonly image = reservationImage;
  protected readonly startsIn = startsIn;

  protected readonly filter = signal<Filter>('all');

  /** The reservation to put in the spotlight. */
  protected readonly next = computed(() => nextUpcoming(this.store.items()));

  protected readonly counts = computed(() => {
    const items = this.store.items();
    const upcoming = items.filter(isUpcoming).length;
    return { all: items.length, upcoming, past: items.length - upcoming };
  });

  protected readonly rows = computed(() => {
    const items = this.store.items();
    switch (this.filter()) {
      case 'upcoming':
        return items.filter(isUpcoming);
      case 'past':
        return items.filter((r) => !isUpcoming(r));
      default:
        return items;
    }
  });
}
