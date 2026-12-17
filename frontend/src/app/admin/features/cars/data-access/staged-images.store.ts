import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { ToastService } from '@core/notifications/toast.service';
import { MAX_CAR_IMAGES } from '@shared/models/car.model';
import { pickValidImages } from './image-rules';

export interface StagedImage {
  key: number;
  file: File;
  preview: string; // blob: URL, revoked when removed
}

/**
 * Images picked on the "new car" page, held in the browser until the car exists.
 * The list order is the final order: the first image becomes the primary one.
 */
@Injectable()
export class StagedImages {
  private readonly toast = inject(ToastService);
  private counter = 0;

  readonly items = signal<StagedImage[]>([]);
  readonly files = computed(() => this.items().map((i) => i.file));

  constructor() {
    inject(DestroyRef).onDestroy(() => this.items().forEach((i) => URL.revokeObjectURL(i.preview)));
  }

  add(files: File[]): void {
    const { accepted, errors } = pickValidImages(files, MAX_CAR_IMAGES - this.items().length);
    errors.forEach((e) => this.toast.error(e));
    const staged = accepted.map((file) => ({
      key: ++this.counter,
      file,
      preview: URL.createObjectURL(file),
    }));
    this.items.update((list) => [...list, ...staged]);
  }

  remove(key: number): void {
    const item = this.items().find((i) => i.key === key);
    if (item) URL.revokeObjectURL(item.preview);
    this.items.update((list) => list.filter((i) => i.key !== key));
  }

  makePrimary(key: number): void {
    this.items.update((list) => {
      const item = list.find((i) => i.key === key);
      return item ? [item, ...list.filter((i) => i.key !== key)] : list;
    });
  }

  move(key: number, delta: -1 | 1): void {
    this.items.update((list) => {
      const from = list.findIndex((i) => i.key === key);
      const to = from + delta;
      if (from < 0 || to < 0 || to >= list.length) return list;
      const copy = [...list];
      [copy[from], copy[to]] = [copy[to], copy[from]];
      return copy;
    });
  }
}
