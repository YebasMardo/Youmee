import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';

export type Theme = 'site' | 'admin';

/** The two themes cannot coexist (same class names, different rules): one stylesheet set at a time. */
const THEMES: Record<Theme, string[]> = {
  site: [
    'site/css/bootstrap.min.css',
    'site/plugins/fontawesome/css/fontawesome.min.css',
    'site/plugins/fontawesome/css/all.min.css',
    'site/plugins/boxicons/css/boxicons.min.css',
    'site/css/feather.css',
    'site/css/style.css',
  ],
  admin: [
    'admin/assets/css/bootstrap.min.css',
    'admin/assets/plugins/tabler-icons/tabler-icons.min.css',
    'admin/assets/css/style.css',
  ],
};

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);
  private current: Theme | null = null;

  /** Resolves once the new stylesheets are applied, so a page never renders unstyled. */
  async use(theme: Theme): Promise<void> {
    if (this.current === theme) return;
    const previous = Array.from(this.doc.head.querySelectorAll('link[data-theme]'));
    await Promise.all(THEMES[theme].map((href) => this.add(href, theme)));
    previous.forEach((link) => link.remove());
    this.current = theme;
  }

  private add(href: string, theme: Theme): Promise<void> {
    return new Promise((resolve) => {
      const link = this.doc.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.dataset['theme'] = theme;
      link.onload = () => resolve();
      link.onerror = () => resolve(); // a missing file must not block navigation
      this.doc.head.appendChild(link);
    });
  }
}
