import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { fileUrl } from '@core/config/api.config';
import { CAR_CATEGORY_LABELS } from '@shared/models/car.model';
import { LabelPipe } from '@shared/pipes/label.pipe';
import { BookingBox } from '../../components/booking-box/booking-box';
import { BreadcrumbBar } from '../../components/breadcrumb-bar/breadcrumb-bar';
import { PublicCarsApi } from '../../data-access/public-cars.api';

const PLACEHOLDER = 'site/img/cars/car.png';

@Component({
  selector: 'app-car-detail',
  imports: [RouterLink, DatePipe, BreadcrumbBar, BookingBox, LabelPipe],
  templateUrl: './car-detail.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CarDetail {
  private readonly api = inject(PublicCarsApi);

  readonly slug = input.required<string>(); // /cars/:slug

  protected readonly categoryLabels = CAR_CATEGORY_LABELS;
  protected readonly car = rxResource({
    params: () => ({ slug: this.slug() }),
    stream: ({ params }) => this.api.get(params.slug),
  });

  /** Image shown large; the visitor picks it from the thumbnails. */
  protected readonly selected = signal(0);
  protected readonly images = computed(() => {
    const urls = this.car.value()?.images.map((i) => fileUrl(i.url)) ?? [];
    return urls.length ? urls : [PLACEHOLDER];
  });

  constructor() {
    effect(() => {
      this.slug();
      this.selected.set(0); // new car -> back to its first image
    });
  }
}
