import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

const WINDOW = 2; // pages shown on each side of the current one

/** Pagination in the public theme's markup. */
@Component({
  selector: 'app-site-pagination',
  templateUrl: './site-pagination.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SitePagination {
  readonly page = input.required<number>();
  readonly total = input.required<number>();
  readonly limit = input.required<number>();
  readonly pageChange = output<number>();

  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.total() / this.limit())),
  );

  protected readonly pages = computed(() => {
    const from = Math.max(1, this.page() - WINDOW);
    const to = Math.min(this.pageCount(), this.page() + WINDOW);
    return Array.from({ length: to - from + 1 }, (_, i) => from + i);
  });

  protected go(page: number): void {
    if (page >= 1 && page <= this.pageCount() && page !== this.page()) this.pageChange.emit(page);
  }
}
