import { fileUrl } from '@core/config/api.config';
import { Reservation } from '@shared/models/reservation.model';
import { isUpcoming } from './data-access/my-reservation-actions';

const PLACEHOLDER = 'site/img/cars/car.png';
const DAY_MS = 86_400_000;

/** Primary image of the reserved car (or a neutral placeholder). */
export function reservationImage(r: Reservation): string {
  const images = r.car?.images ?? [];
  const main = images.find((i) => i.isPrimary) ?? images[0];
  return main ? fileUrl(main.url) : PLACEHOLDER;
}

/** The soonest reservation that has not started yet. */
export function nextUpcoming(list: Reservation[]): Reservation | undefined {
  return list
    .filter(isUpcoming)
    .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime())[0];
}

/** "Aujourd'hui", "Demain", "Dans 12 jours": how far away the start is. */
export function startsIn(r: Reservation): string {
  const start = new Date(r.startAt);
  const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const days = Math.round((startDay - today) / DAY_MS);
  if (days <= 0) return 'Aujourd’hui';
  if (days === 1) return 'Demain';
  return `Dans ${days} jours`;
}
