import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { fileUrl } from '@core/config/api.config';
import { CAR_CATEGORY_LABELS, Car } from '@shared/models/car.model';
import { LabelPipe } from '@shared/pipes/label.pipe';
import { MadPipe } from '@shared/pipes/money.pipe';

const PLACEHOLDER = 'site/img/cars/car.png';

/** One car of the catalogue (home and /cars). */
@Component({
  selector: 'app-car-card',
  imports: [RouterLink, LabelPipe, MadPipe],
  templateUrl: './car-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CarCard {
  readonly car = input.required<Car>();

  protected readonly categoryLabels = CAR_CATEGORY_LABELS;
  protected readonly image = computed(() => {
    const images = this.car().images;
    const main = images.find((i) => i.isPrimary) ?? images[0];
    return main ? fileUrl(main.url) : PLACEHOLDER;
  });
}
