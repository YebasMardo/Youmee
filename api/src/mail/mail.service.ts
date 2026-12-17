import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';
import { ContactMessage } from '../contact/entities/contact-message.entity';
import { RateType, Reservation } from '../reservations/entities/reservation.entity';
import { User } from '../users/entities/user.entity';
import {
  EmailTemplate,
  MAIL_QUEUE,
  SEND_EMAIL_JOB,
  SendEmailJob,
} from './mail.constants';

const TIME_ZONE = 'Africa/Casablanca';
const dateTime = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'full',
  timeStyle: 'short',
  timeZone: TIME_ZONE,
});
const money = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

/** Domain-level producer: one typed method per email, each one only enqueues. */
@Injectable()
export class MailService {
  private readonly adminTo: string;

  constructor(
    @InjectQueue(MAIL_QUEUE) private readonly queue: Queue<SendEmailJob>,
    config: ConfigService,
  ) {
    this.adminTo =
      config.get<string>('MAIL_ADMIN_TO') ??
      config.getOrThrow<string>('ADMIN_EMAIL');
  }

  sendWelcome(user: User) {
    return this.enqueue(`welcome-${user.id}`, {
      to: this.address(user),
      subject: 'Bienvenue chez Youmee',
      template: 'welcome',
      context: { firstName: user.firstName },
    });
  }

  /** Back-office: a new account was created. */
  sendNewUserAlert(user: User) {
    return this.enqueue(`new-user-alert-${user.id}`, {
      to: this.adminTo,
      subject: `Nouvel utilisateur : ${user.firstName} ${user.lastName}`,
      template: 'new-user-alert',
      context: {
        customerName: `${user.firstName} ${user.lastName}`,
        customerEmail: user.email,
        customerPhone: user.phone ?? '-',
      },
    });
  }

  /** Back-office: someone wrote through the public contact form. */
  sendContactMessage(m: ContactMessage) {
    return this.enqueue(`contact-message-${m.id}`, {
      to: this.adminTo,
      subject: `Nouveau message de ${m.name}`,
      template: 'contact-message',
      context: {
        name: m.name,
        email: m.email,
        phone: m.phone ?? '-',
        car: m.carSlug ?? '',
        message: m.message,
      },
    });
  }

  /** Back-office: a customer just paid for a booking. */
  sendReservationAdminAlert(r: Reservation) {
    return this.reservationMail(r, 'reservation-admin-alert', {
      to: this.adminTo,
      subject: `Nouvelle réservation payée #${r.id} - ${r.car!.make} ${r.car!.model}`,
      key: `reservation-admin-alert-${r.id}`,
    });
  }

  sendReservationConfirmed(r: Reservation) {
    return this.reservationMail(r, 'reservation-confirmed', {
      to: this.address(r.user!),
      subject: `Réservation #${r.id} confirmée`,
      key: `reservation-confirmed-${r.id}`,
    });
  }

  /** Customer is told; when the customer cancelled, the back-office is told too. */
  async sendReservationCancelled(r: Reservation, by: 'customer' | 'admin') {
    const ctx = { cancelledBy: by === 'customer' ? 'vous' : "l'agence" };
    await this.reservationMail(r, 'reservation-cancelled', {
      to: this.address(r.user!),
      subject: `Réservation #${r.id} annulée`,
      key: `reservation-cancelled-${r.id}`,
      extra: { ...ctx, forAdmin: false },
    });
    if (by === 'customer')
      await this.reservationMail(r, 'reservation-cancelled', {
        to: this.adminTo,
        subject: `Réservation #${r.id} annulée par le client`,
        key: `reservation-cancelled-admin-${r.id}`,
        extra: { ...ctx, forAdmin: true },
      });
  }

  sendReservationCompleted(r: Reservation) {
    return this.reservationMail(r, 'reservation-completed', {
      to: this.address(r.user!),
      subject: `Merci pour votre location #${r.id}`,
      key: `reservation-completed-${r.id}`,
    });
  }

  // ---- internals ------------------------------------------------------

  private reservationMail(
    r: Reservation,
    template: EmailTemplate,
    o: {
      to: string;
      subject: string;
      key: string;
      extra?: Record<string, unknown>;
    },
  ) {
    return this.enqueue(o.key, {
      to: o.to,
      subject: o.subject,
      template,
      context: { ...this.reservationContext(r), ...o.extra },
    });
  }

  /** `jobId` makes an event delivered twice produce a single email. */
  private enqueue(jobId: string, job: SendEmailJob) {
    return this.queue.add(SEND_EMAIL_JOB, job, { jobId });
  }

  private address(u: Pick<User, 'email' | 'firstName' | 'lastName'>) {
    return `"${`${u.firstName} ${u.lastName}`.replace(/"/g, '')}" <${u.email}>`;
  }

  private reservationContext(r: Reservation) {
    const car = r.car!;
    const user = r.user!;
    const rate = r.withDriver
      ? 'Avec chauffeur'
      : r.rateType === RateType.HOUR
        ? 'Par heure'
        : 'Par jour';
    return {
      reservationId: r.id,
      firstName: user.firstName,
      customerName: `${user.firstName} ${user.lastName}`,
      customerEmail: user.email,
      customerPhone: user.phone ?? '-',
      car: `${car.make} ${car.model}`,
      carYear: car.year,
      startAt: dateTime.format(r.startAt),
      endAt: dateTime.format(r.endAt),
      rate,
      deliveryLocation: r.deliveryLocation,
      notes: r.notes ?? '',
      paid: r.paidAt !== null,
      unitPrice: money.format(r.unitPrice),
      totalPrice: money.format(r.totalPrice),
    };
  }
}
