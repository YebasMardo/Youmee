import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export interface GalleryImage {
  id: number;
  src: string;
  isPrimary: boolean;
}

/** Presentational: file picker + thumbnails. Knows nothing about the API. */
@Component({
  selector: 'app-image-gallery',
  templateUrl: './image-gallery.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImageGallery {
  readonly images = input.required<GalleryImage[]>();
  readonly max = input.required<number>();
  readonly busy = input(false);

  readonly filesAdded = output<File[]>();
  readonly moved = output<{ id: number; delta: -1 | 1 }>();
  readonly primarySet = output<number>();
  readonly removed = output<number>();

  protected onFiles(picker: HTMLInputElement): void {
    this.filesAdded.emit(Array.from(picker.files ?? []));
    picker.value = ''; // allow picking the same file again
  }
}
