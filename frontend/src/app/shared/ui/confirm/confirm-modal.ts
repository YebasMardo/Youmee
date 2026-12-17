import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ConfirmService } from './confirm.service';

const LEAVE_MS = 140; // leaving is quicker than arriving

/** The one confirmation dialog of the app (admin and public). Centred, tone-coloured. */
@Component({
  selector: 'app-confirm-modal',
  templateUrl: './confirm-modal.html',
  styleUrl: './confirm-modal.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmModal {
  protected readonly confirm = inject(ConfirmService);
  protected readonly leaving = signal(false);

  private readonly safeButton = viewChild<ElementRef<HTMLButtonElement>>('safe');
  private readonly mainButton = viewChild<ElementRef<HTMLButtonElement>>('main');

  constructor() {
    // keyboard focus: the harmless choice for a destructive dialog, the action otherwise
    effect(() => {
      const pending = this.confirm.pending();
      if (!pending) return;
      const target = pending.tone === 'danger' ? this.safeButton() : this.mainButton();
      target?.nativeElement.focus({ preventScroll: true });
    });
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.confirm.pending()) this.answer(false);
  }

  protected answer(value: boolean): void {
    if (this.leaving()) return;
    this.leaving.set(true);
    setTimeout(() => {
      this.confirm.answer(value);
      this.leaving.set(false);
    }, LEAVE_MS);
  }
}
