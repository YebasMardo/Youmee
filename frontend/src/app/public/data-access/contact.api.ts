import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '@core/config/api.config';

export interface ContactPayload {
  name: string;
  email: string;
  phone?: string;
  message: string;
  carSlug?: string;
}

@Injectable({ providedIn: 'root' })
export class ContactApi {
  private readonly http = inject(HttpClient);

  send(payload: ContactPayload): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${API_URL}/contact`, payload);
  }
}
