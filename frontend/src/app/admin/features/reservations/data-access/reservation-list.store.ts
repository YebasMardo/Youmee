import { Injectable, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import { ListStore } from '@shared/data-access/list.store';
import { Page, PageQuery } from '@shared/models/page.model';
import { Reservation, ReservationStatus } from '@shared/models/reservation.model';
import { CarsApi } from '../../cars/data-access/cars.api';
import { ReservationActions } from './reservation-actions';
import { ReservationFilters, ReservationsApi } from './reservations.api';

@Injectable()
export class ReservationListStore extends ListStore<ReservationFilters, Reservation> {
  private readonly api = inject(ReservationsApi);
  private readonly actions = inject(ReservationActions);
  private readonly carsApi = inject(CarsApi);

  /** Options of the "car" filter. */
  readonly cars = rxResource({ stream: () => this.carsApi.list({ page: 1, limit: 50 }) });

  constructor() {
    super({});
  }

  protected load(query: ReservationFilters & PageQuery): Observable<Page<Reservation>> {
    return this.api.list(query);
  }

  setStatus(value: string): void {
    this.setFilters({ status: (value || undefined) as ReservationStatus | undefined });
  }

  setCar(value: string): void {
    this.setFilters({ carId: value ? Number(value) : undefined });
  }

  /** `date` comes from <input type="date"> (YYYY-MM-DD). */
  setFrom(date: string): void {
    this.setFilters({ from: date ? `${date}T00:00:00Z` : undefined });
  }

  setTo(date: string): void {
    this.setFilters({ to: date ? `${date}T23:59:59Z` : undefined });
  }

  async changeStatus(r: Reservation, status: ReservationStatus): Promise<void> {
    if (await this.actions.changeStatus(r, status)) this.reload();
  }

  async remove(r: Reservation): Promise<void> {
    if (await this.actions.remove(r)) this.reload();
  }
}
