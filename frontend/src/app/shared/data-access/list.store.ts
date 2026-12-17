import { Signal, WritableSignal, computed, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import { Page, PageQuery } from '../models/page.model';

/**
 * State of a filterable, paginated list (filters, page, loading, items).
 * A feature only implements `load()`; pages just bind to the signals.
 */
export abstract class ListStore<F extends object, T> {
  readonly filters: WritableSignal<F>;
  readonly page = signal(1);
  readonly limit: number;

  readonly items: Signal<T[]>;
  readonly total: Signal<number>;
  readonly loading: Signal<boolean>;
  readonly failed: Signal<boolean>;

  private readonly resource;
  private debounce?: ReturnType<typeof setTimeout>;

  protected abstract load(query: F & PageQuery): Observable<Page<T>>;

  protected constructor(initialFilters: F, limit = 10) {
    this.filters = signal(initialFilters);
    this.limit = limit;
    this.resource = rxResource({
      params: () => ({ ...this.filters(), page: this.page(), limit: this.limit }),
      stream: ({ params }) => this.load(params),
    });
    this.items = computed(() => this.resource.value()?.data ?? []);
    this.total = computed(() => this.resource.value()?.total ?? 0);
    this.loading = this.resource.isLoading;
    this.failed = computed(() => this.resource.status() === 'error');
  }

  setFilters(patch: Partial<F>): void {
    this.filters.update((f) => ({ ...f, ...patch }));
    this.page.set(1);
  }

  /** For text inputs: waits for the user to stop typing. */
  setFiltersDebounced(patch: Partial<F>, ms = 300): void {
    clearTimeout(this.debounce);
    this.debounce = setTimeout(() => this.setFilters(patch), ms);
  }

  goTo(page: number): void {
    this.page.set(page);
  }

  reload(): void {
    this.resource.reload();
  }
}
