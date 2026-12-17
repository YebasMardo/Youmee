import { ChangeDetectionStrategy, Component, effect, inject, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { Car } from '@shared/models/car.model';
import { MadPipe } from '@shared/pipes/money.pipe';
import { BookingStore } from '../../data-access/booking.store';
import { BookingModal } from '../booking-modal/booking-modal';

/** Pricing options + live price estimate of a car (the price is computed by the API). */
@Component({
  selector: 'app-booking-box',
  imports: [ReactiveFormsModule, RouterLink, MadPipe, BookingModal],
  providers: [BookingStore],
  templateUrl: './booking-box.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookingBox {
  protected readonly store = inject(BookingStore);
  protected readonly auth = inject(AuthService);

  readonly car = input.required<Car>();

  constructor() {
    effect(() => this.store.init(this.car()));
  }
}
