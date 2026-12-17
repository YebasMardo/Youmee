import { ChangeDetectionStrategy, Component, effect, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CAR_CATEGORIES, CAR_CATEGORY_LABELS } from '@shared/models/car.model';
import { LabelPipe } from '@shared/pipes/label.pipe';
import { FieldError } from '@shared/ui/field-error/field-error';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { carToFormValue, createCarForm, formToPayload } from '../../car-form.factory';
import { CarEditor } from '../../data-access/car-editor';
import { CarsApi } from '../../data-access/cars.api';
import { CarImageManager } from '../../components/car-image-manager/car-image-manager';
import { StagedImagePicker } from '../../components/staged-image-picker/staged-image-picker';
import { StagedImages } from '../../data-access/staged-images.store';

/** Create (/cars/new) and edit (/cars/:id/edit) share this page. */
@Component({
  selector: 'app-car-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    PageHeader,
    FieldError,
    LabelPipe,
    CarImageManager,
    StagedImagePicker,
  ],
  providers: [StagedImages],
  templateUrl: './car-form.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CarForm {
  protected readonly editor = inject(CarEditor);
  private readonly api = inject(CarsApi);
  private readonly staged = inject(StagedImages);

  readonly id = input<string>(); // present only when editing

  protected readonly categories = CAR_CATEGORIES;
  protected readonly categoryLabels = CAR_CATEGORY_LABELS;
  protected readonly form = createCarForm(inject(NonNullableFormBuilder));

  protected readonly car = rxResource({
    params: () => (this.id() ? { id: Number(this.id()) } : undefined),
    stream: ({ params }) => this.api.get(params.id),
  });

  constructor() {
    effect(() => {
      const car = this.car.value();
      if (car) this.form.reset(carToFormValue(car));
    });
  }

  protected submit(): void {
    if (this.form.invalid) return this.form.markAllAsTouched();
    this.editor.save(
      this.id() ? Number(this.id()) : null,
      formToPayload(this.form.getRawValue()),
      this.staged.files(),
    );
  }
}
