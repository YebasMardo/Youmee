import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthUser } from '@core/auth/auth.models';
import { API_URL } from '@core/config/api.config';

export interface ProfilePatch {
  firstName?: string;
  lastName?: string;
  phone?: string | null; // null clears the number
  email?: string;
  currentPassword?: string; // required when the email changes
}

/** Pure HTTP access to the signed-in user's own account. */
@Injectable({ providedIn: 'root' })
export class AccountApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_URL}/auth`;

  updateProfile(patch: ProfilePatch): Observable<AuthUser> {
    return this.http.patch<AuthUser>(`${this.base}/me`, patch);
  }

  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.http.patch<void>(`${this.base}/password`, { currentPassword, newPassword });
  }

  logoutAll(): Observable<void> {
    return this.http.post<void>(`${this.base}/logout-all`, {});
  }

  /** DELETE with a body: the password confirms the deletion. */
  deleteAccount(password: string): Observable<void> {
    return this.http.request<void>('DELETE', `${this.base}/me`, { body: { password } });
  }
}
