import { Directive, TemplateRef, ViewContainerRef, effect, inject, input } from '@angular/core';
import { Permission } from '@core/auth/auth.models';
import { AuthService } from '@core/auth/auth.service';

/** `<button *appCan="'cars:create'">` renders only if the user holds the permission. */
@Directive({ selector: '[appCan]' })
export class Can {
  private readonly template = inject(TemplateRef);
  private readonly container = inject(ViewContainerRef);
  private readonly auth = inject(AuthService);

  readonly appCan = input.required<Permission>();

  constructor() {
    effect(() => {
      this.container.clear();
      if (this.auth.can(this.appCan())) this.container.createEmbeddedView(this.template);
    });
  }
}
