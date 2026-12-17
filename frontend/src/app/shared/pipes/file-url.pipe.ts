import { Pipe, PipeTransform } from '@angular/core';
import { fileUrl } from '@core/config/api.config';

@Pipe({ name: 'fileUrl' })
export class FileUrlPipe implements PipeTransform {
  transform(path: string): string {
    return fileUrl(path);
  }
}
