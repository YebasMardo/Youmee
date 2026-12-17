import { DatePipe, DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { CAR_CATEGORY_LABELS } from '@shared/models/car.model';
import { LabelPipe } from '@shared/pipes/label.pipe';
import { MadPipe } from '@shared/pipes/money.pipe';
import { BOOKING_OPTION_LABELS, BookingStore } from '../../data-access/booking.store';

const LEAVE_MS = 140; // closing is faster than opening

/**
 * A review of the booking (with the car's photo) before the customer is sent to pay.
 * State lives in BookingStore.
 */
@Component({
  selector: 'app-booking-modal',
  imports: [DatePipe, MadPipe, LabelPipe],
  templateUrl: './booking-modal.html',
  styleUrl: './booking-modal.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookingModal {
  protected readonly store = inject(BookingStore);
  private readonly body = inject(DOCUMENT).body;
  private readonly primary = viewChild<ElementRef<HTMLButtonElement>>('primary');

  protected readonly leaving = signal(false);
  protected readonly optionLabels = BOOKING_OPTION_LABELS;
  protected readonly categoryLabels = CAR_CATEGORY_LABELS;

  constructor() {
    // Portal: move the modal to <body>, out of the car page's stacking contexts (sticky columns,
    // transforms) which would otherwise keep it underneath the site header.
    const host = inject(ElementRef).nativeElement as HTMLElement;
    this.body.appendChild(host);
    inject(DestroyRef).onDestroy(() => host.remove());

    // the page behind must not scroll while a modal is open
    effect(() => this.body.classList.toggle('overflow-hidden', this.store.step() !== 'closed'));
    inject(DestroyRef).onDestroy(() => this.body.classList.remove('overflow-hidden'));
    // keyboard users land on the main action
    effect(() => this.primary()?.nativeElement.focus({ preventScroll: true }));
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.store.step() !== 'closed') this.dismiss();
  }

  protected dismiss(): void {
    if (this.leaving() || this.store.booking()) return;
    this.leaving.set(true);
    setTimeout(() => {
      this.store.closeModal();
      this.leaving.set(false);
    }, LEAVE_MS);
  }
}
