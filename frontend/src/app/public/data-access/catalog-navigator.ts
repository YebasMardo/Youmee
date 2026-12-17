import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';

export type CatalogParams = Partial<{
  q: string;
  category: string;
  withDriver: string;
  availableFrom: string;
  availableTo: string;
  minPrice: string;
  maxPrice: string;
  sort: string;
  page: number;
}>;

/**
 * The catalogue lives in the URL (?q=&category=...): shareable, and the back button works.
 * Both the hero search and the catalogue filters go through here.
 */
@Injectable({ providedIn: 'root' })
export class CatalogNavigator {
  private readonly router = inject(Router);
  private timer?: ReturnType<typeof setTimeout>;

  /** Go to the catalogue with exactly these filters (empty values are dropped). */
  open(params: CatalogParams): void {
    void this.router.navigate(['/cars'], { queryParams: clean(params) });
  }

  /** Same as `update`, for text inputs: waits for the visitor to stop typing. */
  updateDebounced(patch: CatalogParams, ms = 350): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.update(patch), ms);
  }

  /** Change some filters of the current catalogue URL; any filter change goes back to page 1. */
  update(patch: CatalogParams): void {
    void this.router.navigate([], {
      queryParams: clean({ page: patch.page ?? 1, ...patch }),
      queryParamsHandling: 'merge',
    });
  }
}

/** '' / false / 1 (first page) are the defaults: keep the URL short by removing them (null removes on merge). */
function clean(params: CatalogParams): Record<string, string | number | null> {
  return Object.fromEntries(
    Object.entries(params).map(([key, value]) => [
      key,
      value === '' || value === undefined || (key === 'page' && value === 1) ? null : value,
    ]),
  );
}
