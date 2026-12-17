import { Pipe, PipeTransform } from '@angular/core';

/** `{{ car.category | label: categoryLabels }}` -> human text from a label map. */
@Pipe({ name: 'label' })
export class LabelPipe implements PipeTransform {
  transform<K extends string>(value: K | null | undefined, labels: Record<K, string>): string {
    return value ? (labels[value] ?? value) : '-';
  }
}
