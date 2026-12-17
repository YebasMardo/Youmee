import { Pipe, PipeTransform } from '@angular/core';

const format = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

@Pipe({ name: 'mad' })
export class MadPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return value === null || value === undefined ? '-' : `${format.format(value)} MAD`;
  }
}
