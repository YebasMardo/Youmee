import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  template: `<div class="footer d-sm-flex align-items-center justify-content-between bg-white p-3">
    <p>&copy; 2026 Youmee</p>
  </div>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Footer {}
