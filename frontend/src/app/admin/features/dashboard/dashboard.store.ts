import { Injectable, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';
import { Permission } from '@core/auth/auth.models';
import { AuthService } from '@core/auth/auth.service';
import { Car } from '@shared/models/car.model';
import { Page } from '@shared/models/page.model';
import { Reservation, ReservationStatus } from '@shared/models/reservation.model';
import { User } from '@shared/models/user.model';
import { CarsApi } from '../cars/data-access/cars.api';
import { ReservationsApi } from '../reservations/data-access/reservations.api';
import { UsersApi } from '../users/data-access/users.api';

const total = (page$: Observable<Page<unknown>>) => page$.pipe(map((p) => p.total));

/** The API caps a page at 50 rows; the charts read at most CHART_PAGES of them. */
const CHART_PAGE_SIZE = 50;
const CHART_PAGES = 4;
const ACTIVE_CARS_SHOWN = 5;

export interface Customer {
  user: User;
  bookings: number;
}

export interface Series {
  labels: string[];
  values: number[];
}

/** Reservations that bring (or will bring) money in. */
const EARNING_STATUSES: ReservationStatus[] = ['CONFIRMED', 'COMPLETED'];
const earned = (r: Reservation) => (EARNING_STATUSES.includes(r.status) ? r.totalPrice : 0);

const MONTHS = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
const DAY_MS = 86_400_000;

@Injectable()
export class DashboardStore {
  private readonly auth = inject(AuthService);
  private readonly cars = inject(CarsApi);
  private readonly reservations = inject(ReservationsApi);
  private readonly users = inject(UsersApi);

  /** Every figure is loaded only if the user may see it (null = hidden card). */
  readonly stats = rxResource({
    stream: () =>
      forkJoin({
        cars: this.ifCan('cars:read-all', total(this.cars.list({ page: 1, limit: 1 }))),
        latestCar: this.ifCan(
          'cars:read-all',
          this.cars.list({ page: 1, limit: 1, sort: 'newest' }).pipe(map((p) => p.data[0] ?? null)),
        ),
        users: this.ifCan('users:manage', total(this.users.list({ page: 1, limit: 1 }))),
        customers: this.ifCan('users:manage', this.newestCustomers()),
        pending: this.countReservations('PENDING'),
        confirmed: this.countReservations('CONFIRMED'),
        completed: this.countReservations('COMPLETED'),
        totalReservations: this.ifCan(
          'reservations:read-all',
          total(this.reservations.list({ page: 1, limit: 1 })),
        ),
        activeCars: this.ifCan('cars:read-all', this.newestActiveCars()),
        recent: this.ifCan(
          'reservations:read-all',
          this.reservations.list({ page: 1, limit: 5 }).pipe(map((p) => p.data)),
        ),
        history: this.ifCan('reservations:read-all', this.recentHistory()),
      }),
  });

  private readonly history = computed(() => this.stats.value()?.history ?? []);

  /** Total earned (confirmed + completed) over the loaded history. */
  readonly totalEarnings = computed(() => this.history().reduce((sum, r) => sum + earned(r), 0));

  /** Reservations created per month over the last 7 months. */
  readonly reservationsByMonth = computed(() => this.byMonth(() => 1));

  /** Earnings per month over the last 7 months. */
  readonly earningsByMonth = computed(() => this.byMonth(earned));

  /** This month vs last month, in % (null when last month has nothing to compare to). */
  readonly reservationsTrend = computed(() => this.monthTrend(this.reservationsByMonth()));
  readonly earningsTrend = computed(() => this.monthTrend(this.earningsByMonth()));

  /** Earnings per day over the last 7 days, the week's total and its change vs the week before. */
  readonly weekRevenue = computed(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const days = Array.from({ length: 7 }, (_, i) => new Date(today - (6 - i) * DAY_MS));
    const inRange = (from: number, to: number) =>
      this.history()
        .filter((r) => {
          const t = new Date(r.createdAt).getTime();
          return t >= from && t < to;
        })
        .reduce((sum, r) => sum + earned(r), 0);

    const thisWeek = inRange(today - 6 * DAY_MS, today + DAY_MS);
    const lastWeek = inRange(today - 13 * DAY_MS, today - 6 * DAY_MS);
    return {
      labels: days.map((d) => `${d.getDate()} ${MONTHS[d.getMonth()]}`),
      values: days.map((d) => inRange(d.getTime(), d.getTime() + DAY_MS)),
      total: thisWeek,
      change: lastWeek > 0 ? Math.round(((thisWeek - lastWeek) / lastWeek) * 100) : null,
    };
  });

  private countReservations(status: ReservationStatus) {
    return this.ifCan(
      'reservations:read-all',
      total(this.reservations.list({ status, page: 1, limit: 1 })),
    );
  }

  /** The most recent reservations (a few pages, capped): enough to feed the charts. */
  private recentHistory(): Observable<Reservation[]> {
    const page = (n: number) => this.reservations.list({ page: n, limit: CHART_PAGE_SIZE });
    return page(1).pipe(
      switchMap((first) => {
        const pages = Math.min(Math.ceil(first.total / CHART_PAGE_SIZE), CHART_PAGES);
        const rest = Array.from({ length: Math.max(pages - 1, 0) }, (_, i) => page(i + 2));
        return rest.length
          ? forkJoin(rest).pipe(map((others) => [first, ...others].flatMap((p) => p.data)))
          : of(first.data);
      }),
    );
  }

  /** The newest active cars (the admin list has no isActive filter, so it is applied here). */
  private newestActiveCars(): Observable<Car[]> {
    return this.cars
      .list({ page: 1, limit: CHART_PAGE_SIZE, sort: 'newest' })
      .pipe(map((p) => p.data.filter((c) => c.isActive).slice(0, ACTIVE_CARS_SHOWN)));
  }

  /** The newest customers with their number of reservations. */
  private newestCustomers(): Observable<Customer[]> {
    return this.users.list({ page: 1, limit: 5, role: 'USER' }).pipe(
      switchMap((page) =>
        page.data.length
          ? forkJoin(
              page.data.map((user) =>
                total(this.reservations.list({ userId: user.id, page: 1, limit: 1 })).pipe(
                  map((bookings) => ({ user, bookings })),
                ),
              ),
            )
          : of([] as Customer[]),
      ),
    );
  }

  private monthTrend({ values }: Series): number | null {
    const [previous, current] = values.slice(-2);
    return previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;
  }

  private byMonth(value: (r: Reservation) => number): Series {
    const now = new Date();
    const months = Array.from(
      { length: 7 },
      (_, i) => new Date(now.getFullYear(), now.getMonth() - (6 - i), 1),
    );
    return {
      labels: months.map((m) => MONTHS[m.getMonth()]),
      values: months.map((m) =>
        this.history()
          .filter((r) => {
            const d = new Date(r.createdAt);
            return d.getFullYear() === m.getFullYear() && d.getMonth() === m.getMonth();
          })
          .reduce((sum, r) => sum + value(r), 0),
      ),
    };
  }

  private ifCan<T>(permission: Permission, request$: Observable<T>): Observable<T | null> {
    return this.auth.can(permission) ? request$ : of(null);
  }
}
