import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';

/** Mobile menu of the public site; the theme opens it through a class on <html>. */
@Injectable({ providedIn: 'root' })
export class MenuState {
  private readonly root = inject(DOCUMENT).documentElement;

  readonly open = signal(false);

  constructor() {
    effect(() => this.root.classList.toggle('menu-opened', this.open()));
  }

  show(): void {
    this.open.set(true);
  }

  close(): void {
    this.open.set(false);
  }
}
