import { Injectable, inject } from '@angular/core';
import { fileUrl } from '@core/config/api.config';
import { ToastService } from '@core/notifications/toast.service';
import { succeeded } from '@shared/data-access/succeeded';
import { Car } from '@shared/models/car.model';
import { ConfirmService } from '@shared/ui/confirm/confirm.service';
import { CarsApi } from './cars.api';

/** User-facing workflows on a car: confirm -> call -> notify. */
@Injectable({ providedIn: 'root' })
export class CarActions {
  private readonly api = inject(CarsApi);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  /** Returns true when the car was actually deleted. */
  async remove(car: Car): Promise<boolean> {
    const ok = await this.confirm.ask({
      title: 'Supprimer la voiture',
      message: `Êtes-vous sûr de vouloir supprimer ${car.make} ${car.model} ?`,
      confirmLabel: 'Supprimer',
      image: (() => {
        const main = car.images.find((i) => i.isPrimary) ?? car.images[0];
        return main ? fileUrl(main.url) : undefined;
      })(),
    });
    if (!ok || !(await succeeded(this.api.remove(car.id)))) return false;
    this.toast.success('Voiture supprimée.');
    return true;
  }
}
