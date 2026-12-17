import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  inject,
  input,
  output,
} from '@angular/core';
import { CAR_CATEGORIES, CAR_CATEGORY_LABELS } from '@shared/models/car.model';
import { LabelPipe } from '@shared/pipes/label.pipe';
import { CatalogNavigator } from '../../data-access/catalog-navigator';
import { CatalogQuery } from '../../data-access/public-cars.api';

/**
 * Filter sidebar of the catalogue. Desktop: a sticky card. Phone / tablet: an off-canvas drawer
 * (`open` is driven by the page). Every change goes to the URL through CatalogNavigator.
 */
@Component({
  selector: 'app-catalog-filters',
  imports: [LabelPipe],
  templateUrl: './catalog-filters.html',
  styleUrl: './catalog-filters.css',
  host: { '[class.is-open]': 'open()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogFilters {
  protected readonly nav = inject(CatalogNavigator);

  readonly query = input.required<CatalogQuery>();
  readonly open = input(false);
  readonly total = input<number>();
  readonly activeCount = input(0);
  readonly closed = output<void>();

  protected readonly categories = CAR_CATEGORIES;
  protected readonly categoryLabels = CAR_CATEGORY_LABELS;

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.open()) this.closed.emit();
  }

  protected reset(): void {
    this.nav.open({});
    this.closed.emit();
  }
}
