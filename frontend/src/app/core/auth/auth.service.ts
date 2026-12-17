import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  EMPTY,
  Observable,
  catchError,
  finalize,
  firstValueFrom,
  of,
  shareReplay,
  switchMap,
  tap,
} from 'rxjs';
import { API_URL } from '../config/api.config';
import { ToastService } from '../notifications/toast.service';
import { AuthResponse, AuthUser, Permission, RegisterPayload } from './auth.models';
import { ADMIN_HOME, ADMIN_LOGIN, CUSTOMER_LOGIN } from './auth.paths';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  private readonly _token = signal<string | null>(null); // in memory only, never in storage
  private refresh$: Observable<AuthResponse> | null = null;

  readonly user = signal<AuthUser | null>(null);
  readonly isLoggedIn = computed(() => this.user() !== null);
  /** Back-office access = at least one permission. */
  readonly isAdmin = computed(() => (this.user()?.permissions.length ?? 0) > 0);

  get token(): string | null {
    return this._token();
  }

  can(permission: Permission): boolean {
    return this.user()?.permissions.includes(permission) ?? false;
  }

  /** Customer or admin login: the session is simply opened. */
  login(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${API_URL}/auth/login`, { email, password })
      .pipe(tap((r) => this.open(r)));
  }

  /** Back-office login: customers (no permission) are signed straight back out. */
  adminLogin(email: string, password: string): Observable<AuthResponse> {
    return this.login(email, password).pipe(
      switchMap((r) => (this.isAdmin() ? of(r) : this.rejectNonAdmin())),
    );
  }

  register(payload: RegisterPayload): Observable<AuthUser> {
    return this.http.post<AuthUser>(`${API_URL}/auth/register`, payload);
  }

  /** Creates the account and signs the new customer in. */
  signUp(payload: RegisterPayload): Observable<AuthResponse> {
    return this.register(payload).pipe(
      switchMap(() => this.login(payload.email, payload.password)),
    );
  }

  /** Keeps the signed-in user in sync after a profile edit. */
  setUser(user: AuthUser): void {
    this.user.set(user);
  }

  /** One refresh at a time, even if ten requests fail together. */
  refresh(): Observable<AuthResponse> {
    return (this.refresh$ ??= this.http.post<AuthResponse>(`${API_URL}/auth/refresh`, {}).pipe(
      tap((r) => this.open(r)),
      finalize(() => (this.refresh$ = null)),
      shareReplay(1),
    ));
  }

  /** At startup: resume the session thanks to the httpOnly cookie. */
  restoreSession(): Promise<unknown> {
    return firstValueFrom(this.refresh().pipe(catchError(() => of(null))), { defaultValue: null });
  }

  /** Ends this device's session, then goes to `to` (home for customers, login for the back-office). */
  logout(to = '/'): void {
    this.http
      .post<void>(`${API_URL}/auth/logout`, {})
      .pipe(
        catchError(() => of(null)),
        finalize(() => this.leave(to)),
      )
      .subscribe();
  }

  /** The session is over (server refused it, or every session was revoked): go sign in again. */
  expire(returnUrl = this.router.url): void {
    this.close();
    const adminSide = returnUrl.startsWith(ADMIN_HOME);
    void this.router.navigate([adminSide ? ADMIN_LOGIN : CUSTOMER_LOGIN], {
      queryParams: returnUrl === ADMIN_HOME || returnUrl === '/' ? {} : { returnUrl },
    });
  }

  /** Close locally then navigate (no returnUrl: the user left on purpose). */
  leave(to: string): void {
    this.close();
    void this.router.navigateByUrl(to);
  }

  private close(): void {
    this._token.set(null);
    this.user.set(null);
  }

  private open(r: AuthResponse): void {
    this._token.set(r.accessToken);
    this.user.set(r.user);
  }

  private rejectNonAdmin(): Observable<never> {
    this.toast.error('Accès réservé aux administrateurs.');
    return this.http.post<void>(`${API_URL}/auth/logout`, {}).pipe(
      catchError(() => of(null)),
      tap(() => this.close()),
      switchMap(() => EMPTY),
    );
  }
}
