import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { MadPipe } from '@shared/pipes/money.pipe';
import { isUpcoming } from '../../data-access/my-reservation-actions';
import { MyReservationsStore } from '../../data-access/my-reservations.store';
import { nextUpcoming, startsIn } from '../../reservation-view';

/**
 * Frame of the customer area: a greeting with live figures, the tabs, and the page itself.
 * (No banner and no side menu: the content gets the whole width.)
 */
@Component({
  selector: 'app-account-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MadPipe],
  templateUrl: './account-shell.html',
  styleUrl: './account-shell.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountShell {
  protected readonly auth = inject(AuthService);
  private readonly store = inject(MyReservationsStore);

  protected readonly firstName = computed(() => this.auth.user()?.firstName ?? '');

  protected readonly stats = computed(() => {
    const items = this.store.items();
    return {
      upcoming: items.filter(isUpcoming).length,
      completed: items.filter((r) => r.status === 'COMPLETED').length,
      booked: items
        .filter((r) => r.status === 'CONFIRMED' || r.status === 'COMPLETED')
        .reduce((sum, r) => sum + r.totalPrice, 0),
    };
  });

  /** One sentence about what comes next. */
  protected readonly nextTrip = computed(() => {
    const next = nextUpcoming(this.store.items());
    if (!next) return null;
    return { car: `${next.car?.make ?? ''} ${next.car?.model ?? ''}`.trim(), when: startsIn(next) };
  });
}
