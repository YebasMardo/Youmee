import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';

/** The "Pas encore de compte ? [S'inscrire]" pill of the top bar (set in the route's `data`). */
export interface AuthSwitch {
  question: string;
  label: string;
  link: string;
}

/**
 * Frame of the login / register pages: a white form card beside a visual panel, on the brand
 * gradient. Not encapsulated on purpose: the pages rendered in the outlet use these `auth-*`
 * classes too (all scoped under `.auth-shell`).
 */
@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, RouterLink],
  templateUrl: './auth-layout.html',
  styleUrl: './auth-layout.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthLayout {
  private readonly router = inject(Router);

  protected readonly year = new Date().getFullYear();

  /** Switch pill of the page currently shown, keeping its ?returnUrl. */
  protected readonly switch = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      startWith(null),
      map(() => {
        let route = this.router.routerState.snapshot.root;
        while (route.firstChild) route = route.firstChild;
        const data = route.data['switch'] as AuthSwitch | undefined;
        const returnUrl = route.queryParams['returnUrl'] as string | undefined;
        return data ? { ...data, queryParams: returnUrl ? { returnUrl } : {} } : null;
      }),
    ),
    { initialValue: null },
  );
}
