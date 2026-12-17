import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { LayoutState } from '../layout-state';
import { NAV } from '../nav.config';
import { AdminNotifications } from '../notifications';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Sidebar {
  private readonly auth = inject(AuthService);
  protected readonly layout = inject(LayoutState);
  protected readonly notifications = inject(AdminNotifications);

  /** Menu filtered by the user's permissions; empty sections disappear. */
  protected readonly sections = computed(() =>
    NAV.map((section) => ({
      ...section,
      items: section.items.filter((i) => !i.permission || this.auth.can(i.permission)),
    })).filter((section) => section.items.length > 0),
  );
}
