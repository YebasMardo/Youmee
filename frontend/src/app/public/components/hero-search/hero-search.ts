import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { CAR_CATEGORIES, CAR_CATEGORY_LABELS } from '@shared/models/car.model';
import { LabelPipe } from '@shared/pipes/label.pipe';
import { CatalogNavigator } from '../../data-access/catalog-navigator';

/** Search bar of the home hero: sends the visitor to the catalogue with these filters applied. */
@Component({
  selector: 'app-hero-search',
  imports: [ReactiveFormsModule, LabelPipe],
  templateUrl: './hero-search.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeroSearch {
  private readonly catalog = inject(CatalogNavigator);

  protected readonly categories = CAR_CATEGORIES;
  protected readonly categoryLabels = CAR_CATEGORY_LABELS;
  protected readonly form = inject(NonNullableFormBuilder).group({
    q: [''],
    category: [''],
    withDriver: [''],
  });

  protected search(): void {
    const { q, category, withDriver } = this.form.getRawValue();
    this.catalog.open({ q: q.trim(), category, withDriver });
  }
}
