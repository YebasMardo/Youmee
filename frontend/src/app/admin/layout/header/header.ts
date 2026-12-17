import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ADMIN_LOGIN } from '@core/auth/auth.paths';
import { AuthService } from '@core/auth/auth.service';
import { Can } from '@shared/directives/can.directive';
import { LayoutState } from '../layout-state';

@Component({
  selector: 'app-header',
  imports: [RouterLink, Can],
  templateUrl: './header.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Header {
  protected readonly auth = inject(AuthService);
  protected readonly layout = inject(LayoutState);
  protected readonly adminLogin = ADMIN_LOGIN;
}
