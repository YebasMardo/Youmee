import { fileUrl } from '@core/config/api.config';
import { Reservation } from '../../models/reservation.model';
import { ConfirmDetail } from './confirm.service';

const money = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });
const when = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

/** Photo and key facts of a reservation, ready to drop into a confirm dialog. */
export function reservationConfirm(r: Reservation): { image?: string; details: ConfirmDetail[] } {
  const images = r.car?.images ?? [];
  const main = images.find((i) => i.isPrimary) ?? images[0];
  const details: ConfirmDetail[] = [];
  if (r.car) details.push({ label: 'Voiture', value: `${r.car.make} ${r.car.model}` });
  if (r.user) details.push({ label: 'Client', value: `${r.user.firstName} ${r.user.lastName}` });
  details.push({ label: 'Du', value: when(r.startAt) }, { label: 'Au', value: when(r.endAt) });
  details.push({ label: 'Total', value: `${money.format(r.totalPrice)} MAD`, emphasis: true });
  return { image: main ? fileUrl(main.url) : undefined, details };
}
