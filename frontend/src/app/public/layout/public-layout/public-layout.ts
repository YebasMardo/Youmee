import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmModal } from '@shared/ui/confirm/confirm-modal';
import { SiteFooter } from '../footer/footer';
import { MenuState } from '../menu-state';
import { SiteNavbar } from '../navbar/navbar';

@Component({
  selector: 'app-public-layout',
  imports: [RouterOutlet, SiteNavbar, SiteFooter, ConfirmModal],
  template: `
    <app-site-navbar />
    <router-outlet />
    <app-site-footer />
    <div class="sidebar-overlay" [class.opened]="menu.open()" (click)="menu.close()"></div>
    <app-confirm-modal />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicLayout {
  protected readonly menu = inject(MenuState);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.menu.close()); // never leave <html> in "menu-opened"
  }
}
