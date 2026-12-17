import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { FieldError } from '@shared/ui/field-error/field-error';
import { BreadcrumbBar } from '../../components/breadcrumb-bar/breadcrumb-bar';
import { ContactApi } from '../../data-access/contact.api';
import { SITE } from '../../site.config';

@Component({
  selector: 'app-contact',
  imports: [ReactiveFormsModule, BreadcrumbBar, FieldError],
  templateUrl: './contact.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Contact {
  private readonly api = inject(ContactApi);

  // /contact?car=<slug>&message=<text>: set when a visitor writes from a car page
  readonly car = input<string>();
  readonly message = input<string>();

  protected readonly site = SITE;
  protected readonly sending = signal(false);
  protected readonly sent = signal(false);

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    phone: ['', [Validators.pattern(/^\+?[\d\s-]{8,20}$/)]],
    message: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(3000)]],
  });

  constructor() {
    effect(() => {
      const prefill = this.message();
      if (prefill) this.form.controls.message.setValue(prefill);
    });
  }

  protected submit(): void {
    if (this.form.invalid) return this.form.markAllAsTouched();
    this.sending.set(true);
    const { name, email, phone, message } = this.form.getRawValue();
    this.api
      .send({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        message: message.trim(),
        carSlug: this.car() || undefined,
      })
      .pipe(finalize(() => this.sending.set(false)))
      .subscribe(() => {
        this.sent.set(true);
        this.form.reset();
      });
  }
}
