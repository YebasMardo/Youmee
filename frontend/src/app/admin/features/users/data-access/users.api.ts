import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Role } from '@core/auth/auth.models';
import { API_URL } from '@core/config/api.config';
import { toParams } from '@shared/data-access/http-params';
import { Page, PageQuery } from '@shared/models/page.model';
import { User } from '@shared/models/user.model';

export interface UserFilters {
  q?: string;
  role?: Role;
  isActive?: 'true' | 'false'; // sent as a query string
}

export interface UserPatch {
  role?: Role;
  isActive?: boolean;
}

/** Pure HTTP access to /admin/users. */
@Injectable({ providedIn: 'root' })
export class UsersApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_URL}/admin/users`;

  list(query: UserFilters & PageQuery): Observable<Page<User>> {
    return this.http.get<Page<User>>(this.base, { params: toParams(query) });
  }

  get(id: number): Observable<User> {
    return this.http.get<User>(`${this.base}/${id}`);
  }

  update(id: number, patch: UserPatch): Observable<User> {
    return this.http.patch<User>(`${this.base}/${id}`, patch);
  }
}
