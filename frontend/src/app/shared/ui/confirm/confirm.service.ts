import { Injectable, signal } from '@angular/core';

/** Colour and icon of the dialog: success (confirm), danger (delete / cancel), neutral. */
export type ConfirmTone = 'success' | 'danger' | 'neutral';

export interface ConfirmDetail {
  label: string;
  value: string;
  /** Shown big and centred under the other details (e.g. the total). */
  emphasis?: boolean;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  /** Label of the harmless button (default: Annuler). */
  cancelLabel?: string;
  tone?: ConfirmTone;
  /** @deprecated use `tone`. `danger: false` means a neutral dialog. */
  danger?: boolean;
  /** Photo shown on top of the dialog (e.g. the car). */
  image?: string;
  /** Key facts, laid out centred. */
  details?: ConfirmDetail[];
}

export interface PendingConfirm extends ConfirmOptions {
  tone: ConfirmTone;
  resolve: (answer: boolean) => void;
}

/** `await confirm.ask(...)` anywhere; the single <app-confirm-modal> renders it. */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly pending = signal<PendingConfirm | null>(null);

  ask(options: ConfirmOptions): Promise<boolean> {
    const tone = options.tone ?? (options.danger === false ? 'neutral' : 'danger');
    return new Promise((resolve) => this.pending.set({ ...options, tone, resolve }));
  }

  answer(value: boolean): void {
    this.pending()?.resolve(value);
    this.pending.set(null);
  }
}
