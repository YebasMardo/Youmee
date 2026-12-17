import {
  BadGatewayException,
  ConflictException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import type Stripe from 'stripe';
import { DataSource, EntityManager, Repository } from 'typeorm';
import {
  DomainEvent,
  ReservationStatusChangedEvent,
} from '../events/domain.events';
import {
  HOLDS_CAR,
  Reservation,
  ReservationStatus,
} from '../reservations/entities/reservation.entity';
import { StripeService } from './stripe.service';

/** How long an unpaid reservation keeps its car (Stripe's minimum session life is 30 min). */
export const HOLD_MINUTES = 31;

const dateFr = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Africa/Casablanca',
});

/** Payment rules: start a checkout, and turn Stripe's verdict into a booked (or freed) car. */
@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly stripe: StripeService,
    private readonly dataSource: DataSource,
    private readonly events: EventEmitter2,
    @InjectRepository(Reservation)
    private readonly repo: Repository<Reservation>,
  ) {}

  holdExpiry = () => new Date(Date.now() + HOLD_MINUTES * 60_000);

  /**
   * Opens the Stripe Checkout of a PENDING reservation and returns its URL.
   * The car is re-checked first: no payment page is offered for a car someone else holds.
   */
  async startCheckout(reservationId: number): Promise<string> {
    const r = await this.repo.findOne({
      where: { id: reservationId },
      relations: { car: true, user: true },
    });
    if (!r || r.status !== ReservationStatus.PENDING || !r.holdExpiresAt)
      throw new ConflictException(
        "Cette réservation n'attend pas de paiement.",
      );
    if (r.holdExpiresAt.getTime() <= Date.now())
      throw new ConflictException(
        'Le délai de paiement est dépassé. Faites une nouvelle réservation.',
      );
    if (await this.isTaken(this.repo.manager, r))
      throw new ConflictException(
        'Cette voiture vient d’être réservée pour cette période.',
      );
    try {
      const session = await this.stripe.createCheckoutSession({
        reservationId: r.id,
        customerEmail: r.user!.email,
        productName: `Location ${r.car!.make} ${r.car!.model}`,
        description: `Du ${dateFr.format(r.startAt)} au ${dateFr.format(r.endAt)}`,
        amount: r.totalPrice,
        expiresAt: r.holdExpiresAt,
      });
      await this.repo.update(r.id, { stripeSessionId: session.id });
      return session.url!;
    } catch (error) {
      this.logger.error(
        `Checkout for reservation #${r.id} failed: ${(error as Error).message}`,
      );
      throw new BadGatewayException(
        'Le paiement est momentanément indisponible. Réessayez dans un instant.',
      );
    }
  }

  /** URL of the still-open payment page of a reservation ("Payer maintenant"). */
  async resumeCheckout(reservationId: number): Promise<string> {
    const r = await this.withIds(reservationId);
    if (r?.status !== ReservationStatus.PENDING || !r.stripeSessionId)
      throw new ConflictException(
        "Cette réservation n'attend pas de paiement.",
      );
    const session = await this.stripe.retrieveSession(r.stripeSessionId);
    if (session.status !== 'open' || !session.url)
      throw new ConflictException(
        'Le délai de paiement est dépassé. Faites une nouvelle réservation.',
      );
    return session.url;
  }

  /** A reservation is being cancelled: close its payment page, or give the money back. */
  async release(reservationId: number): Promise<void> {
    const r = await this.withIds(reservationId);
    if (!r) return;
    if (r.paidAt && r.stripePaymentIntentId) {
      try {
        await this.stripe.refund(r.stripePaymentIntentId, r.id);
        this.logger.log(`Reservation #${r.id} refunded`);
      } catch (error) {
        this.logger.error(
          `Refund of reservation #${r.id} failed: ${(error as Error).message}`,
        );
        // the cancellation must not go through while the money is still taken
        throw new BadGatewayException(
          'Le remboursement a échoué. La réservation n’a pas été annulée, réessayez.',
        );
      }
    } else if (r.stripeSessionId) {
      try {
        await this.stripe.expireSession(r.stripeSessionId);
      } catch {
        /* already expired or paid just now: the webhook sorts it out */
      }
    }
  }

  /**
   * The customer is back from Stripe: ask Stripe directly whether the session was paid, so the
   * booking is confirmed even if the webhook is late or not reachable. Same rules as the webhook.
   */
  async syncPayment(reservationId: number): Promise<void> {
    const r = await this.withIds(reservationId);
    if (r?.status !== ReservationStatus.PENDING || !r.stripeSessionId) return;
    const session = await this.stripe.retrieveSession(r.stripeSessionId);
    if (session.payment_status === 'paid') await this.onPaid(session);
  }

  // ---- webhook --------------------------------------------------------

  async handleEvent(event: Stripe.Event): Promise<void> {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded':
        return this.onPaid(event.data.object);
      case 'checkout.session.expired':
        return this.onExpired(event.data.object);
      default:
        return; // events we did not subscribe to
    }
  }

  private async onPaid(session: Stripe.Checkout.Session) {
    if (session.payment_status !== 'paid') return; // async method: wait for the success event
    const id = Number(session.metadata?.reservationId);
    const intent =
      typeof session.payment_intent === 'string'
        ? session.payment_intent
        : (session.payment_intent?.id ?? null);

    const outcome = await this.dataSource.transaction(async (m) => {
      const r = await m
        .createQueryBuilder(Reservation, 'r')
        .setLock('pessimistic_write')
        .where('r.id = :id', { id })
        .getOne();
      if (!r) return { kind: 'unknown' as const };
      if (r.status === ReservationStatus.CONFIRMED)
        return { kind: 'already' as const }; // webhook delivered twice

      const amountOk =
        session.amount_total === this.stripe.toMinorUnits(r.totalPrice) &&
        session.currency === this.stripe.currency;
      if (!amountOk) return { kind: 'mismatch' as const, r };
      // a reservation cancelled or expired meanwhile, or a car someone else holds now
      if (r.status !== ReservationStatus.PENDING || (await this.isTaken(m, r)))
        return { kind: 'lost' as const, r };

      await m.update(Reservation, r.id, {
        status: ReservationStatus.CONFIRMED,
        paidAt: new Date(),
        holdExpiresAt: null,
        stripeSessionId: session.id,
        stripePaymentIntentId: intent,
      });
      return { kind: 'confirmed' as const, r };
    });

    switch (outcome.kind) {
      case 'confirmed':
        this.logger.log(`Reservation #${id} paid and confirmed`);
        this.emit(id, ReservationStatus.PENDING, ReservationStatus.CONFIRMED);
        return;
      case 'lost':
        // the customer paid for something that can no longer be honoured: give it back
        this.logger.warn(`Reservation #${id} paid but no longer available`);
        if (intent) await this.stripe.refund(intent, id);
        return;
      case 'mismatch':
        this.logger.error(
          `Reservation #${id}: paid amount does not match the price, not confirmed`,
        );
        return;
      case 'unknown':
        this.logger.warn(`Paid session ${session.id} has no known reservation`);
        return;
      case 'already':
        return;
    }
  }

  private async onExpired(session: Stripe.Checkout.Session) {
    const id = Number(session.metadata?.reservationId);
    const res = await this.repo.update(
      { id, status: ReservationStatus.PENDING },
      { status: ReservationStatus.CANCELLED, holdExpiresAt: null },
    );
    if (res.affected) {
      this.logger.log(`Reservation #${id}: payment window expired, car freed`);
      this.emit(id, ReservationStatus.PENDING, ReservationStatus.CANCELLED);
    }
  }

  // ---- internals ------------------------------------------------------

  /** Another reservation holds the car during this period. */
  private isTaken(m: EntityManager, r: Reservation) {
    return m
      .createQueryBuilder(Reservation, 'r')
      .where('r.carId = :carId AND r.id <> :id', { carId: r.carId, id: r.id })
      .andWhere(HOLDS_CAR)
      .andWhere('r.startAt < :end AND r.endAt > :start', {
        start: r.startAt,
        end: r.endAt,
      })
      .getExists();
  }

  private withIds(id: number) {
    return this.repo
      .createQueryBuilder('r')
      .addSelect(['r.stripeSessionId', 'r.stripePaymentIntentId'])
      .where('r.id = :id', { id })
      .getOne();
  }

  private emit(
    reservationId: number,
    from: ReservationStatus,
    to: ReservationStatus,
  ) {
    this.events.emit(DomainEvent.RESERVATION_STATUS_CHANGED, {
      reservationId,
      from,
      to,
      by: 'system',
    } satisfies ReservationStatusChangedEvent);
  }
}
