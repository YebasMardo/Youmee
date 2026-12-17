import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface SiteCrumb {
  label: string;
  link?: string | string[];
}

/** Title banner at the top of every inner page. */
@Component({
  selector: 'app-breadcrumb-bar',
  imports: [RouterLink],
  template: `<div class="breadcrumb-bar">
    <div class="container">
      <div class="row align-items-center text-center">
        <div class="col-md-12 col-12">
          <h2 class="breadcrumb-title">{{ title() }}</h2>
          <nav aria-label="breadcrumb" class="page-breadcrumb">
            <ol class="breadcrumb">
              <li class="breadcrumb-item"><a routerLink="/">Accueil</a></li>
              @for (crumb of crumbs(); track crumb.label) {
                @if (crumb.link) {
                  <li class="breadcrumb-item">
                    <a [routerLink]="crumb.link">{{ crumb.label }}</a>
                  </li>
                } @else {
                  <li class="breadcrumb-item active" aria-current="page">{{ crumb.label }}</li>
                }
              }
            </ol>
          </nav>
        </div>
      </div>
    </div>
  </div>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BreadcrumbBar {
  readonly title = input.required<string>();
  readonly crumbs = input<SiteCrumb[]>([]);
}
