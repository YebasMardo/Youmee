import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { CAR_CATEGORY_LABELS } from '@shared/models/car.model';
import { LabelPipe } from '@shared/pipes/label.pipe';
import { BreadcrumbBar } from '../../components/breadcrumb-bar/breadcrumb-bar';
import { CarCard } from '../../components/car-card/car-card';
import { CatalogFilters } from '../../components/catalog-filters/catalog-filters';
import { SitePagination } from '../../components/site-pagination/site-pagination';
import { CatalogNavigator } from '../../data-access/catalog-navigator';
import { parseCatalogQuery } from '../../data-access/catalog-query';
import { PublicCarsApi } from '../../data-access/public-cars.api';

const DESKTOP_MIN_WIDTH = 992; // the sidebar is a permanent column from here (Bootstrap "lg")

/** /cars: every filter lives in the URL (?q=&category=&withDriver=&minPrice=&maxPrice=&availableFrom=&availableTo=&sort=&page=). */
@Component({
  selector: 'app-car-list',
  imports: [BreadcrumbBar, CarCard, CatalogFilters, SitePagination, LabelPipe],
  templateUrl: './car-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CarList {
  private readonly api = inject(PublicCarsApi);
  private readonly body = inject(DOCUMENT).body;
  protected readonly nav = inject(CatalogNavigator);

  // bound from the query string by the router
  readonly q = input<string>();
  readonly category = input<string>();
  readonly withDriver = input<string>();
  readonly availableFrom = input<string>();
  readonly availableTo = input<string>();
  readonly minPrice = input<string>();
  readonly maxPrice = input<string>();
  readonly sort = input<string>();
  readonly page = input<string>();

  protected readonly categoryLabels = CAR_CATEGORY_LABELS;

  /** Drawer state (phone / tablet only; on desktop the sidebar is always there). */
  protected readonly filtersOpen = signal(false);

  protected readonly query = computed(() =>
    parseCatalogQuery({
      q: this.q(),
      category: this.category(),
      withDriver: this.withDriver(),
      availableFrom: this.availableFrom(),
      availableTo: this.availableTo(),
      minPrice: this.minPrice(),
      maxPrice: this.maxPrice(),
      sort: this.sort(),
      page: this.page(),
    }),
  );

  protected readonly cars = rxResource({
    params: () => this.query(),
    stream: ({ params }) => this.api.list(params),
  });

  /** Number of active filters (shown on the "Filtres" button). */
  protected readonly activeCount = computed(() => {
    const q = this.query();
    return [
      q.q,
      q.category,
      q.withDriver,
      q.availableFrom,
      q.minPrice !== undefined || q.maxPrice !== undefined,
    ].filter(Boolean).length;
  });

  constructor() {
    // the page behind the drawer must not scroll
    effect(() => this.body.classList.toggle('overflow-hidden', this.filtersOpen()));
    inject(DestroyRef).onDestroy(() => this.body.classList.remove('overflow-hidden'));
  }

  /** Rotating a tablet / resizing to desktop: the drawer turns into the sidebar, so reset it. */
  @HostListener('window:resize')
  protected onResize(): void {
    if (this.filtersOpen() && window.innerWidth >= DESKTOP_MIN_WIDTH) this.filtersOpen.set(false);
  }
}
