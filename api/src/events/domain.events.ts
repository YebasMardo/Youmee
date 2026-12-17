import { ReservationStatus } from '../reservations/entities/reservation.entity';

/** Domain events: emitters say what happened, listeners decide what to do about it. */
export const DomainEvent = {
  USER_REGISTERED: 'user.registered',
  CONTACT_MESSAGE_RECEIVED: 'contact.message-received',
  RESERVATION_STATUS_CHANGED: 'reservation.status-changed',
} as const;

export interface UserRegisteredEvent {
  userId: number;
}

export interface ContactMessageReceivedEvent {
  messageId: number;
}

export interface ReservationStatusChangedEvent {
  reservationId: number;
  from: ReservationStatus;
  to: ReservationStatus;
  /** Who triggered it: the customer, the back-office, or the system (Stripe payment / expiry). */
  by: 'customer' | 'admin' | 'system';
}
