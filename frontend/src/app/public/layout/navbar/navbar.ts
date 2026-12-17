import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { fromEvent, map, startWith } from 'rxjs';
import { AuthService } from '@core/auth/auth.service';
import { MenuState } from '../menu-state';

const STICKY_AFTER_PX = 150;

@Component({
  selector: 'app-site-navbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteNavbar {
  protected readonly menu = inject(MenuState);
  protected readonly auth = inject(AuthService);

  protected readonly scrolled = toSignal(
    fromEvent(window, 'scroll').pipe(
      map(() => window.scrollY >= STICKY_AFTER_PX),
      startWith(false),
    ),
    { initialValue: false },
  );
}
