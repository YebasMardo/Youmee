import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { Can } from '@shared/directives/can.directive';
import { CAR_CATEGORY_LABELS, Car } from '@shared/models/car.model';
import { FileUrlPipe } from '@shared/pipes/file-url.pipe';
import { LabelPipe } from '@shared/pipes/label.pipe';
import { MadPipe } from '@shared/pipes/money.pipe';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { CarActions } from '../../data-access/car-actions';
import { CarsApi } from '../../data-access/cars.api';

@Component({
  selector: 'app-car-detail',
  imports: [RouterLink, DatePipe, Can, PageHeader, LabelPipe, MadPipe, FileUrlPipe],
  templateUrl: './car-detail.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CarDetail {
  private readonly api = inject(CarsApi);
  private readonly actions = inject(CarActions);
  private readonly router = inject(Router);

  readonly id = input.required<string>();

  protected readonly categoryLabels = CAR_CATEGORY_LABELS;
  protected readonly car = rxResource({
    params: () => ({ id: Number(this.id()) }),
    stream: ({ params }) => this.api.get(params.id),
  });

  protected async remove(car: Car): Promise<void> {
    if (await this.actions.remove(car)) void this.router.navigateByUrl('/admin/cars');
  }
}
