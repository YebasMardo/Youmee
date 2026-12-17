import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ContactMessage } from '../contact/entities/contact-message.entity';
import { DomainEvent } from '../events/domain.events';
import type {
  ContactMessageReceivedEvent,
  ReservationStatusChangedEvent,
  UserRegisteredEvent,
} from '../events/domain.events';
import {
  Reservation,
  ReservationStatus,
} from '../reservations/entities/reservation.entity';
import { User } from '../users/entities/user.entity';
import { MailService } from './mail.service';

/**
 * Turns domain events into emails. Enqueueing is best-effort: a Redis or mail problem
 * is logged and must never fail the request that caused the event.
 */
@Injectable()
export class MailListener {
  private readonly logger = new Logger(MailListener.name);

  constructor(
    private readonly mail: MailService,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Reservation)
    private readonly reservations: Repository<Reservation>,
    @InjectRepository(ContactMessage)
    private readonly messages: Repository<ContactMessage>,
  ) {}

  @OnEvent(DomainEvent.USER_REGISTERED)
  onUserRegistered({ userId }: UserRegisteredEvent) {
    return this.safely('welcome', async () => {
      const user = await this.users.findOneBy({ id: userId });
      if (!user) return;
      await Promise.all([this.mail.sendWelcome(user), this.mail.sendNewUserAlert(user)]);
    });
  }

  @OnEvent(DomainEvent.CONTACT_MESSAGE_RECEIVED)
  onContactMessage({ messageId }: ContactMessageReceivedEvent) {
    return this.safely('contact message', async () => {
      const message = await this.messages.findOneBy({ id: messageId });
      if (message) await this.mail.sendContactMessage(message);
    });
  }

  @OnEvent(DomainEvent.RESERVATION_STATUS_CHANGED)
  onStatusChanged({ reservationId, to, by }: ReservationStatusChangedEvent) {
    return this.safely(`reservation ${to}`, async () => {
      const r = await this.load(reservationId);
      if (!r) return;
      if (to === ReservationStatus.CONFIRMED)
        // the payment went through: the customer gets the proof, the agency the work
        await Promise.all([
          this.mail.sendReservationConfirmed(r),
          this.mail.sendReservationAdminAlert(r),
        ]);
      else if (to === ReservationStatus.CANCELLED && by !== 'system')
        // (an unpaid hold that simply ran out is not worth an email)
        await this.mail.sendReservationCancelled(r, by);
      else if (to === ReservationStatus.COMPLETED)
        await this.mail.sendReservationCompleted(r);
      // back to PENDING: nothing to tell the customer
    });
  }

  private load(id: number) {
    return this.reservations.findOne({
      where: { id },
      relations: { car: true, user: true },
    });
  }

  private async safely(what: string, work: () => Promise<void>) {
    try {
      await work();
    } catch (error) {
      this.logger.error(`Could not queue "${what}" email: ${(error as Error).message}`);
    }
  }
}
