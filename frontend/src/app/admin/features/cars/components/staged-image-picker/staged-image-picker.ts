import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MAX_CAR_IMAGES } from '@shared/models/car.model';
import { StagedImages } from '../../data-access/staged-images.store';
import { ImageGallery } from '../image-gallery/image-gallery';

/** Images of a car that does not exist yet: kept in the browser, uploaded on save. */
@Component({
  selector: 'app-staged-image-picker',
  imports: [ImageGallery],
  template: `<app-image-gallery
    [images]="gallery()"
    [max]="max"
    (filesAdded)="staged.add($event)"
    (moved)="staged.move($event.id, $event.delta)"
    (primarySet)="staged.makePrimary($event)"
    (removed)="staged.remove($event)"
  />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StagedImagePicker {
  protected readonly staged = inject(StagedImages); // provided by the page
  protected readonly max = MAX_CAR_IMAGES;

  protected readonly gallery = computed(() =>
    this.staged.items().map((i, index) => ({ id: i.key, src: i.preview, isPrimary: index === 0 })),
  );
}
