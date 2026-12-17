import { Injectable, signal } from '@angular/core';

/** UI state of the shell: collapsed sidebar (desktop) and open drawer (mobile). */
@Injectable({ providedIn: 'root' })
export class LayoutState {
  readonly mini = signal(false);
  readonly mobileOpen = signal(false);

  toggleMini(): void {
    this.mini.update((v) => !v);
  }

  toggleMobile(): void {
    this.mobileOpen.update((v) => !v);
  }

  closeMobile(): void {
    this.mobileOpen.set(false);
  }
}
