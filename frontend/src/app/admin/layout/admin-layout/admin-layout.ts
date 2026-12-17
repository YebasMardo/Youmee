import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmModal } from '@shared/ui/confirm/confirm-modal';
import { Footer } from '../footer/footer';
import { Header } from '../header/header';
import { LayoutState } from '../layout-state';
import { Sidebar } from '../sidebar/sidebar';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, Header, Sidebar, Footer, ConfirmModal],
  templateUrl: './admin-layout.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLayout {
  protected readonly layout = inject(LayoutState);
  private readonly body = inject(DOCUMENT).body;

  constructor() {
    // the theme collapses the sidebar through a class on <body>
    effect(() => this.body.classList.toggle('mini-sidebar', this.layout.mini()));
  }
}
