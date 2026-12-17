import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Placeholder row for tables: loading, error or empty. Use as <tr app-empty-row ...>. */
@Component({
  selector: 'tr[app-empty-row]',
  template: `<td [attr.colspan]="colspan()" class="text-center py-5">
    @if (loading()) {
      <div class="spinner-border spinner-border-sm text-primary" role="status"></div>
    } @else if (failed()) {
      <i class="ti ti-alert-triangle fs-24 text-danger d-block mb-2"></i>
      <p class="text-muted mb-0">Impossible de charger les données.</p>
    } @else {
      <i class="ti ti-mood-sad fs-24 text-muted d-block mb-2"></i>
      <p class="text-muted mb-0">{{ message() }}</p>
    }
  </td>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyRow {
  readonly colspan = input.required<number>();
  readonly loading = input(false);
  readonly failed = input(false);
  readonly message = input('Aucun résultat');
}
