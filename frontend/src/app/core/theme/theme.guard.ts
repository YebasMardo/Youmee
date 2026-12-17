import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { Theme, ThemeService } from './theme.service';

/** Loads the stylesheets of a section before it renders. */
export const themeGuard =
  (theme: Theme): CanActivateFn =>
  async () => {
    await inject(ThemeService).use(theme);
    return true;
  };
