import { Car } from './car.model';
import { User } from './user.model';

export const RESERVATION_STATUSES = ['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED'] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export const RESERVATION_STATUS_LABELS: Record<ReservationStatus, string> = {
  PENDING: 'En attente de paiement',
  CONFIRMED: 'Confirmée',
  CANCELLED: 'Annulée',
  COMPLETED: 'Terminée',
};

/**
 * Same rules as the API: CANCELLED and COMPLETED are final, and only a payment confirms
 * a reservation (no manual confirmation).
 */
export const NEXT_STATUSES: Record<ReservationStatus, ReservationStatus[]> = {
  PENDING: ['CANCELLED'],
  CONFIRMED: ['COMPLETED', 'CANCELLED'],
  CANCELLED: [],
  COMPLETED: [],
};

/** Button wording / icon / colour for moving a reservation to a status. */
export const STATUS_ACTIONS: Record<
  ReservationStatus,
  { label: string; icon: string; button: string }
> = {
  PENDING: { label: 'Remettre en attente', icon: 'ti-clock', button: 'btn-outline-secondary' },
  CONFIRMED: { label: 'Confirmer', icon: 'ti-check', button: 'btn-outline-success' },
  COMPLETED: { label: 'Terminer', icon: 'ti-flag-check', button: 'btn-outline-primary' },
  CANCELLED: { label: 'Annuler', icon: 'ti-x', button: 'btn-outline-danger' },
};

export type RateType = 'DAY' | 'HOUR';

export const RATE_TYPE_LABELS: Record<RateType, string> = {
  DAY: 'Par jour',
  HOUR: 'Par heure',
};

export interface Reservation {
  id: number;
  carId: number;
  userId: number;
  startAt: string;
  endAt: string;
  withDriver: boolean;
  rateType: RateType;
  deliveryLocation: string;
  notes: string | null;
  unitPrice: number;
  totalPrice: number;
  status: ReservationStatus;
  paidAt: string | null;
  /** Unpaid reservations keep the car until then (null once paid). */
  holdExpiresAt: string | null;
  createdAt: string;
  updatedAt: string;
  car?: Car;
  user?: User;
}

/** Admin can only change status and logistics, never dates or price. */
export interface ReservationPatch {
  status?: ReservationStatus;
  deliveryLocation?: string;
  notes?: string | null;
}

/** Statuses that still hold the car (upcoming reservations). */
export const BLOCKING_STATUSES: ReservationStatus[] = ['PENDING', 'CONFIRMED'];
