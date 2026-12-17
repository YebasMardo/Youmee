import { Pipe, PipeTransform } from '@angular/core';
import { CarImage } from '../models/car.model';

/** Relative URL of the primary image (or the first one), null if the car has none. */
@Pipe({ name: 'primaryImage' })
export class PrimaryImagePipe implements PipeTransform {
  transform(images: CarImage[] | undefined): string | null {
    return (images?.find((i) => i.isPrimary) ?? images?.[0])?.url ?? null;
  }
}
