import { Injectable, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MyReservationActions } from './my-reservation-actions';
import { MyReservationsApi } from './my-reservations.api';
import { Reservation } from '@shared/models/reservation.model';

/** The customer's reservation list (provided by the account routes). */
@Injectable()
export class MyReservationsStore {
  private readonly api = inject(MyReservationsApi);
  private readonly actions = inject(MyReservationActions);

  private readonly resource = rxResource({ stream: () => this.api.list() });

  readonly items = computed(() => this.resource.value() ?? []);
  readonly loading = this.resource.isLoading;
  readonly failed = computed(() => this.resource.status() === 'error');

  reload(): void {
    this.resource.reload();
  }

  async cancel(r: Reservation): Promise<void> {
    if (await this.actions.cancel(r)) this.reload();
  }
}
