import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { Observable, catchError, filter, forkJoin, map, of, switchMap, timer } from 'rxjs';
import { AuthService } from '@core/auth/auth.service';
import { MessagesApi } from '../features/messages/data-access/messages.api';
import { ReservationsApi } from '../features/reservations/data-access/reservations.api';
import { UsersApi } from '../features/users/data-access/users.api';

export type NotificationKey = 'reservations' | 'users' | 'messages';

const POLL_MS = 30_000;
const SEEN_PREFIX = 'admin-seen-';

/**
 * Sidebar badges. Reservations and users count what was created since the admin last opened
 * that page; messages count the unread ones (the inbox already tracks that).
 */
@Injectable({ providedIn: 'root' })
export class AdminNotifications {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly reservations = inject(ReservationsApi);
  private readonly users = inject(UsersApi);
  private readonly messages = inject(MessagesApi);

  readonly counts = signal<Record<NotificationKey, number>>({
    reservations: 0,
    users: 0,
    messages: 0,
  });

  constructor() {
    const destroyRef = inject(DestroyRef);

    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(destroyRef),
      )
      .subscribe((e) => {
        if (e.urlAfterRedirects.startsWith('/admin/reservations')) this.markSeen('reservations');
        if (e.urlAfterRedirects.startsWith('/admin/users')) this.markSeen('users');
      });

    timer(0, POLL_MS)
      .pipe(
        switchMap(() => this.fetch()),
        takeUntilDestroyed(destroyRef),
      )
      .subscribe((counts) => this.counts.set(counts));
  }

  markSeen(key: NotificationKey): void {
    this.write(key, Date.now());
    this.counts.update((c) => ({ ...c, [key]: 0 }));
  }

  private fetch() {
    return forkJoin({
      reservations: this.auth.can('reservations:read-all')
        ? this.newSince(
            'reservations',
            this.reservations.list({ page: 1, limit: 50 }).pipe(map((p) => p.data)),
          )
        : of(0),
      users: this.auth.can('users:manage')
        ? this.newSince(
            'users',
            this.users.list({ page: 1, limit: 50, role: 'USER' }).pipe(map((p) => p.data)),
          )
        : of(0),
      messages: this.auth.can('messages:manage')
        ? this.messages.list({ isRead: 'false', page: 1, limit: 1 }).pipe(
            map((p) => p.total),
            catchError(() => of(0)),
          )
        : of(0),
    });
  }

  private newSince(key: NotificationKey, rows$: Observable<{ createdAt: string }[]>) {
    return rows$.pipe(
      map((rows) => {
        const seen = this.read(key);
        return rows.filter((r) => new Date(r.createdAt).getTime() > seen).length;
      }),
      catchError(() => of(0)),
    );
  }

  /** First visit: start counting from now, so existing data does not flood the badges. */
  private read(key: NotificationKey): number {
    try {
      const stored = localStorage.getItem(SEEN_PREFIX + key);
      if (stored) return Number(stored);
    } catch {
      /* storage unavailable: fall through */
    }
    const now = Date.now();
    this.write(key, now);
    return now;
  }

  private write(key: NotificationKey, at: number): void {
    try {
      localStorage.setItem(SEEN_PREFIX + key, String(at));
    } catch {
      /* storage unavailable: badges reset on reload */
    }
  }
}
