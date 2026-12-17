import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '@core/config/api.config';
import { toParams } from '@shared/data-access/http-params';
import { Page, PageQuery } from '@shared/models/page.model';
import { Reservation, ReservationPatch, ReservationStatus } from '@shared/models/reservation.model';

export interface ReservationFilters {
  status?: ReservationStatus;
  carId?: number;
  userId?: number;
  from?: string; // ISO datetime: reservations ending after
  to?: string; // ISO datetime: reservations starting before
}

/** Pure HTTP access to the reservations back-office routes. */
@Injectable({ providedIn: 'root' })
export class ReservationsApi {
  private readonly http = inject(HttpClient);

  list(query: ReservationFilters & PageQuery): Observable<Page<Reservation>> {
    return this.http.get<Page<Reservation>>(`${API_URL}/admin/reservations`, {
      params: toParams(query),
    });
  }

  get(id: number): Observable<Reservation> {
    return this.http.get<Reservation>(`${API_URL}/reservations/${id}`);
  }

  update(id: number, patch: ReservationPatch): Observable<Reservation> {
    return this.http.patch<Reservation>(`${API_URL}/admin/reservations/${id}`, patch);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/admin/reservations/${id}`);
  }
}
