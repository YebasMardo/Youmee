import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CAR_CATEGORIES, CAR_CATEGORY_LABELS } from '@shared/models/car.model';
import { LabelPipe } from '@shared/pipes/label.pipe';
import { MadPipe } from '@shared/pipes/money.pipe';
import { CarCard } from '../../components/car-card/car-card';
import { HeroSearch } from '../../components/hero-search/hero-search';
import { PublicCarsApi } from '../../data-access/public-cars.api';

const FEATURED_COUNT = 6;

@Component({
  selector: 'app-home',
  imports: [RouterLink, HeroSearch, CarCard, LabelPipe, MadPipe],
  templateUrl: './home.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  private readonly api = inject(PublicCarsApi);

  protected readonly categories = CAR_CATEGORIES;
  protected readonly categoryLabels = CAR_CATEGORY_LABELS;

  protected readonly featured = rxResource({
    stream: () => this.api.list({ sort: 'newest', page: 1, limit: FEATURED_COUNT }),
  });

  /** Lowest daily price of the fleet, shown in the hero. */
  private readonly cheapest = rxResource({
    stream: () => this.api.list({ sort: 'price_asc', page: 1, limit: 1 }),
  });
  protected readonly fromPrice = computed(() => this.cheapest.value()?.data[0]?.pricePerDay);
}
