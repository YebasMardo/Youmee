import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { fileUrl } from '@core/config/api.config';
import { CarImage, MAX_CAR_IMAGES } from '@shared/models/car.model';
import { CarImagesStore } from '../../data-access/car-images.store';
import { ImageGallery } from '../image-gallery/image-gallery';

/** Images of an existing car: every change is sent to the API immediately. */
@Component({
  selector: 'app-car-image-manager',
  imports: [ImageGallery],
  providers: [CarImagesStore],
  template: `<app-image-gallery
    [images]="gallery()"
    [max]="max"
    [busy]="store.busy()"
    (filesAdded)="store.upload($event)"
    (moved)="store.move($event.id, $event.delta)"
    (primarySet)="store.setPrimary($event)"
    (removed)="store.remove($event)"
  />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CarImageManager {
  protected readonly store = inject(CarImagesStore);
  protected readonly max = MAX_CAR_IMAGES;

  readonly carId = input.required<number>();
  readonly images = input.required<CarImage[]>();

  protected readonly gallery = computed(() =>
    this.store.images().map((i) => ({ id: i.id, src: fileUrl(i.url), isPrimary: i.isPrimary })),
  );

  constructor() {
    effect(() => this.store.init(this.carId(), this.images()));
  }
}
