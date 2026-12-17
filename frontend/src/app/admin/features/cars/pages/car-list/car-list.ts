import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Can } from '@shared/directives/can.directive';
import { CAR_CATEGORIES, CAR_CATEGORY_LABELS } from '@shared/models/car.model';
import { FileUrlPipe } from '@shared/pipes/file-url.pipe';
import { LabelPipe } from '@shared/pipes/label.pipe';
import { MadPipe } from '@shared/pipes/money.pipe';
import { PrimaryImagePipe } from '@shared/pipes/primary-image.pipe';
import { EmptyRow } from '@shared/ui/empty-row/empty-row';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Pagination } from '@shared/ui/pagination/pagination';
import { CarListStore } from '../../data-access/car-list.store';

@Component({
  selector: 'app-car-list',
  imports: [
    RouterLink,
    Can,
    PageHeader,
    Pagination,
    EmptyRow,
    LabelPipe,
    MadPipe,
    FileUrlPipe,
    PrimaryImagePipe,
  ],
  templateUrl: './car-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CarList {
  protected readonly store = inject(CarListStore);
  protected readonly categories = CAR_CATEGORIES;
  protected readonly categoryLabels = CAR_CATEGORY_LABELS;
}
