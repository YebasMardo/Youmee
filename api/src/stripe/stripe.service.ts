import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';

export interface CheckoutInput {
  reservationId: number;
  customerEmail: string;
  productName: string;
  description: string;
  /** Total in the currency's major unit (MAD), converted to minor units here. */
  amount: number;
  expiresAt: Date;
}

/** The only place that talks to the Stripe SDK. */
@Injectable()
export class StripeService {
  private readonly client: Stripe;
  private readonly webhookSecret: string;
  readonly currency: string;
  private readonly frontUrl: string;

  constructor(config: ConfigService) {
    this.client = new Stripe(config.getOrThrow<string>('STRIPE_SECRET_KEY'));
    this.webhookSecret = config.getOrThrow<string>('STRIPE_WEBHOOK_KEY');
    this.currency = config.getOrThrow<string>('STRIPE_CURRENCY').toLowerCase();
    this.frontUrl = config.getOrThrow<string>('CORS_ORIGIN').replace(/\/$/, '');
  }

  /** Stripe amounts are integers in the smallest unit (centimes). */
  toMinorUnits = (amount: number) => Math.round(amount * 100);

  createCheckoutSession(i: CheckoutInput) {
    const page = `${this.frontUrl}/account/reservations/${i.reservationId}`;
    return this.client.checkout.sessions.create(
      {
        mode: 'payment',
        customer_email: i.customerEmail,
        client_reference_id: String(i.reservationId),
        metadata: { reservationId: String(i.reservationId) },
        payment_intent_data: {
          metadata: { reservationId: String(i.reservationId) },
        },
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: this.currency,
              unit_amount: this.toMinorUnits(i.amount),
              product_data: { name: i.productName, description: i.description },
            },
          },
        ],
        // Stripe wants 30 min to 24 h: the reservation hold ends exactly when the session does
        expires_at: Math.floor(i.expiresAt.getTime() / 1000),
        success_url: `${page}?payment=success`,
        cancel_url: `${page}?payment=cancelled`,
      },
      { idempotencyKey: `checkout-reservation-${i.reservationId}` },
    );
  }

  retrieveSession(id: string) {
    return this.client.checkout.sessions.retrieve(id);
  }

  expireSession(id: string) {
    return this.client.checkout.sessions.expire(id);
  }

  /** Full refund; the key makes a retried call refund once. */
  refund(paymentIntentId: string, reservationId: number) {
    return this.client.refunds.create(
      { payment_intent: paymentIntentId },
      { idempotencyKey: `refund-reservation-${reservationId}` },
    );
  }

  /** Throws if the signature does not match: the body is not from Stripe. */
  constructEvent(rawBody: Buffer, signature: string) {
    return this.client.webhooks.constructEvent(
      rawBody,
      signature,
      this.webhookSecret,
    );
  }
}
