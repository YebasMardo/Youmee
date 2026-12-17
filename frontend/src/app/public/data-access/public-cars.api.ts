import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '@core/config/api.config';
import { toParams } from '@shared/data-access/http-params';
import { Car, CarCategory } from '@shared/models/car.model';
import { Page } from '@shared/models/page.model';
import { RateType } from '@shared/models/reservation.model';

export type CatalogSort = 'newest' | 'price_asc' | 'price_desc';

/** What the catalogue page and the hero search can ask for. */
export interface CatalogQuery {
  q?: string;
  category?: CarCategory;
  withDriver?: boolean;
  availableFrom?: string; // YYYY-MM-DD
  availableTo?: string; // YYYY-MM-DD
  minPrice?: number; // per day
  maxPrice?: number;
  sort: CatalogSort;
  page: number;
  limit: number;
}

export interface QuoteRequest {
  carId: number;
  startAt: string; // ISO
  endAt: string; // ISO
  rateType: RateType;
  withDriver: boolean;
}

export interface Quote extends QuoteRequest {
  unitPrice: number;
  units: number;
  totalPrice: number;
}

/** Pure HTTP access to the public (no login) car endpoints. */
@Injectable({ providedIn: 'root' })
export class PublicCarsApi {
  private readonly http = inject(HttpClient);

  list(query: CatalogQuery): Observable<Page<Car>> {
    const { availableFrom, availableTo, withDriver, ...rest } = query;
    const params = toParams({
      ...rest,
      withDriver: withDriver ? 'true' : undefined,
      // the API wants datetimes: cover the whole first and last day
      availableFrom: availableFrom && availableTo ? `${availableFrom}T00:00:00Z` : undefined,
      availableTo: availableFrom && availableTo ? `${availableTo}T23:59:59Z` : undefined,
    });
    return this.http.get<Page<Car>>(`${API_URL}/cars`, { params });
  }

  get(slug: string): Observable<Car> {
    return this.http.get<Car>(`${API_URL}/cars/${encodeURIComponent(slug)}`);
  }

  quote(request: QuoteRequest): Observable<Quote> {
    return this.http.post<Quote>(`${API_URL}/reservations/quote`, request);
  }
}
