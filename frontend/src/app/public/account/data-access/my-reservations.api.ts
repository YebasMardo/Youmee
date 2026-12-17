import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '@core/config/api.config';
import { RateType, Reservation } from '@shared/models/reservation.model';

export interface NewReservation {
  carId: number;
  startAt: string; // ISO
  endAt: string; // ISO
  rateType: RateType;
  withDriver: boolean;
  deliveryLocation: string;
  notes?: string | null;
}

/** The reservation just created, with the Stripe page where it must be paid. */
export interface CreatedReservation extends Reservation {
  checkoutUrl: string;
}

export interface MyReservationPatch {
  deliveryLocation?: string;
  notes?: string | null;
}

/** Pure HTTP access to the signed-in customer's reservations. */
@Injectable({ providedIn: 'root' })
export class MyReservationsApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_URL}/reservations`;

  list(): Observable<Reservation[]> {
    return this.http.get<Reservation[]>(`${this.base}/me`);
  }

  get(id: number): Observable<Reservation> {
    return this.http.get<Reservation>(`${this.base}/${id}`);
  }

  create(payload: NewReservation): Observable<CreatedReservation> {
    return this.http.post<CreatedReservation>(this.base, payload);
  }

  /** Payment page of an unpaid reservation ("Payer maintenant"). */
  checkout(id: number): Observable<{ checkoutUrl: string }> {
    return this.http.post<{ checkoutUrl: string }>(`${this.base}/${id}/checkout`, {});
  }

  update(id: number, patch: MyReservationPatch): Observable<Reservation> {
    return this.http.patch<Reservation>(`${this.base}/${id}`, patch);
  }

  /** Back from Stripe: the API checks the payment with Stripe and confirms the booking. */
  syncPayment(id: number): Observable<Reservation> {
    return this.http.post<Reservation>(`${this.base}/${id}/sync-payment`, {});
  }

  cancel(id: number): Observable<Reservation> {
    return this.http.post<Reservation>(`${this.base}/${id}/cancel`, {});
  }
}
