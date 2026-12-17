import { Injectable, computed, inject, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder } from '@angular/forms';
import { debounceTime, map } from 'rxjs';
import { fileUrl } from '@core/config/api.config';
import { Car } from '@shared/models/car.model';
import { MyReservationsApi } from '../account/data-access/my-reservations.api';
import { PublicCarsApi, QuoteRequest } from './public-cars.api';

/** The three ways to rent: by the day, by the hour, or by the day with a driver. */
export type BookingOption = 'DAY' | 'HOUR' | 'DRIVER';

export const BOOKING_OPTION_LABELS: Record<BookingOption, string> = {
  DAY: 'Par jour',
  HOUR: 'Par heure',
  DRIVER: 'Avec chauffeur (par jour)',
};

/** closed -> recap (review); confirming sends the customer to the Stripe payment page. */
export type BookingStep = 'closed' | 'recap';

const MAX_DAYS = 365; // same limit as the API
const MIN_LOCATION = 2;
const PLACEHOLDER = 'site/img/cars/car.png';

type BookingValue = {
  option: BookingOption;
  startAt: string;
  endAt: string;
  deliveryLocation: string;
  notes: string;
};

/** Price estimate, review modal and booking of the car detail page. */
@Injectable()
export class BookingStore {
  private readonly api = inject(PublicCarsApi);
  private readonly reservations = inject(MyReservationsApi);

  readonly form = inject(NonNullableFormBuilder).group({
    option: ['DAY' as BookingOption],
    startAt: [''], // datetime-local
    endAt: [''],
    deliveryLocation: [''],
    notes: [''],
  });

  readonly car = signal<Car | null>(null);
  readonly booking = signal(false);
  readonly step = signal<BookingStep>('closed');
  /** What the customer typed when he opened the review (the modal shows this snapshot). */
  readonly draft = signal<BookingValue | null>(null);

  readonly driverOffered = computed(() => this.car()?.pricePerDayWithDriver != null);

  /** Primary photo of the car (used by the review modal). */
  readonly carImage = computed(() => {
    const images = this.car()?.images ?? [];
    const main = images.find((i) => i.isPrimary) ?? images[0];
    return main ? fileUrl(main.url) : PLACEHOLDER;
  });

  private readonly values = toSignal(
    this.form.valueChanges.pipe(
      debounceTime(250),
      map(() => this.form.getRawValue()),
    ),
    { initialValue: this.form.getRawValue() },
  );

  /** null until the form describes a valid rental period. */
  private readonly request = computed(() => toQuoteRequest(this.car(), this.values()));

  /** The price comes from the API, the single source of truth for pricing rules. */
  readonly quote = rxResource({
    params: () => this.request() ?? undefined,
    stream: ({ params }) => this.api.quote(params),
  });

  /** A price is known and the delivery place is filled in. */
  readonly canBook = computed(
    () => !!this.quote.value() && this.values().deliveryLocation.trim().length >= MIN_LOCATION,
  );

  init(car: Car): void {
    this.car.set(car);
  }

  /** "Réserver": review everything before anything is sent. */
  openRecap(): void {
    if (!this.canBook()) return;
    this.draft.set(this.form.getRawValue());
    this.step.set('recap');
  }

  closeModal(): void {
    if (this.booking()) return; // never close while the request is in flight
    this.step.set('closed');
  }

  /**
   * Creates the reservation (the API recomputes the price, checks that the car is free and
   * holds it), then sends the customer to pay. Payment is what confirms the booking.
   */
  confirm(): void {
    const quote = this.quote.value();
    const draft = this.draft();
    if (!quote || !draft || this.booking()) return;
    this.booking.set(true);
    this.reservations
      .create({
        carId: quote.carId,
        startAt: quote.startAt,
        endAt: quote.endAt,
        rateType: quote.rateType,
        withDriver: quote.withDriver,
        deliveryLocation: draft.deliveryLocation.trim(),
        notes: draft.notes.trim() || null,
      })
      .subscribe({
        // stay in the "sending" state while the browser leaves for Stripe
        next: ({ checkoutUrl }) => window.location.assign(checkoutUrl),
        error: () => this.booking.set(false),
      });
  }
}

function toQuoteRequest(car: Car | null, v: BookingValue): QuoteRequest | null {
  if (!car || !v.startAt || !v.endAt) return null;
  const start = new Date(v.startAt);
  const end = new Date(v.endAt);
  const ms = end.getTime() - start.getTime();
  if (Number.isNaN(ms) || ms <= 0 || ms > MAX_DAYS * 86_400_000) return null;
  if (v.option === 'DRIVER' && car.pricePerDayWithDriver == null) return null;
  return {
    carId: car.id,
    startAt: start.toISOString(),
    endAt: end.toISOString(),
    rateType: v.option === 'HOUR' ? 'HOUR' : 'DAY',
    withDriver: v.option === 'DRIVER',
  };
}
