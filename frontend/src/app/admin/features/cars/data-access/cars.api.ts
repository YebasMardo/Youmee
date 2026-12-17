import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '@core/config/api.config';
import { toParams } from '@shared/data-access/http-params';
import { Car, CarCategory, CarImage, CarPayload } from '@shared/models/car.model';
import { Page, PageQuery } from '@shared/models/page.model';

export interface CarFilters {
  q?: string;
  category?: CarCategory;
  sort?: 'newest' | 'price_asc' | 'price_desc';
}

/** Pure HTTP access to /admin/cars; no state, no UI. */
@Injectable({ providedIn: 'root' })
export class CarsApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_URL}/admin/cars`;

  list(query: CarFilters & PageQuery): Observable<Page<Car>> {
    return this.http.get<Page<Car>>(this.base, { params: toParams(query) });
  }

  get(id: number): Observable<Car> {
    return this.http.get<Car>(`${this.base}/${id}`);
  }

  create(payload: CarPayload): Observable<Car> {
    return this.http.post<Car>(this.base, payload);
  }

  update(id: number, payload: Partial<CarPayload>): Observable<Car> {
    return this.http.patch<Car>(`${this.base}/${id}`, payload);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  // ---- images (each call returns the car's full, ordered image list) ----

  uploadImages(id: number, files: File[]): Observable<CarImage[]> {
    const body = new FormData();
    files.forEach((f) => body.append('files', f));
    return this.http.post<CarImage[]>(`${this.base}/${id}/images`, body);
  }

  removeImage(id: number, imageId: number): Observable<CarImage[]> {
    return this.http.delete<CarImage[]>(`${this.base}/${id}/images/${imageId}`);
  }

  setPrimaryImage(id: number, imageId: number): Observable<CarImage[]> {
    return this.http.patch<CarImage[]>(`${this.base}/${id}/images/${imageId}/primary`, {});
  }

  reorderImages(id: number, imageIds: number[]): Observable<CarImage[]> {
    return this.http.put<CarImage[]>(`${this.base}/${id}/images/order`, { imageIds });
  }
}
