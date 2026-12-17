import { Injectable, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { ToastService } from '@core/notifications/toast.service';
import { CarImage, MAX_CAR_IMAGES } from '@shared/models/car.model';
import { ConfirmService } from '@shared/ui/confirm/confirm.service';
import { CarsApi } from './cars.api';
import { pickValidImages } from './image-rules';

/** Gallery of one existing car (provided by the image-manager component). */
@Injectable()
export class CarImagesStore {
  private readonly api = inject(CarsApi);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  private carId = 0;

  readonly images = signal<CarImage[]>([]);
  readonly busy = signal(false);

  init(carId: number, images: CarImage[]): void {
    this.carId = carId;
    this.images.set(images);
  }

  upload(files: File[]): void {
    const { accepted, errors } = pickValidImages(files, MAX_CAR_IMAGES - this.images().length);
    errors.forEach((e) => this.toast.error(e));
    if (accepted.length) this.run(this.api.uploadImages(this.carId, accepted));
  }

  async remove(imageId: number): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Supprimer l’image',
      message: 'Cette image sera définitivement supprimée.',
      confirmLabel: 'Supprimer',
    });
    if (ok) this.run(this.api.removeImage(this.carId, imageId));
  }

  setPrimary(imageId: number): void {
    this.run(this.api.setPrimaryImage(this.carId, imageId));
  }

  /** Swaps the image with its neighbour (-1 = earlier, +1 = later). */
  move(imageId: number, delta: -1 | 1): void {
    const ids = this.images().map((i) => i.id);
    const from = ids.indexOf(imageId);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= ids.length) return;
    [ids[from], ids[to]] = [ids[to], ids[from]];
    this.run(this.api.reorderImages(this.carId, ids));
  }

  private run(request$: ReturnType<CarsApi['uploadImages']>): void {
    this.busy.set(true);
    request$
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe((images) => this.images.set(images));
  }
}
