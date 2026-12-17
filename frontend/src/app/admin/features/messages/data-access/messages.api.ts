import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '@core/config/api.config';
import { toParams } from '@shared/data-access/http-params';
import { ContactMessage } from '@shared/models/message.model';
import { Page, PageQuery } from '@shared/models/page.model';

export interface MessageFilters {
  isRead?: 'true' | 'false'; // sent as a query string
}

/** Pure HTTP access to /admin/messages. */
@Injectable({ providedIn: 'root' })
export class MessagesApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_URL}/admin/messages`;

  list(query: MessageFilters & PageQuery): Observable<Page<ContactMessage>> {
    return this.http.get<Page<ContactMessage>>(this.base, { params: toParams(query) });
  }

  setRead(id: number, isRead: boolean): Observable<ContactMessage> {
    return this.http.patch<ContactMessage>(`${this.base}/${id}`, { isRead });
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
