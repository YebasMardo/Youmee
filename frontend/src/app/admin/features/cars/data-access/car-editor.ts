import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { defaultIfEmpty, finalize, map, of, switchMap } from 'rxjs';
import { ToastService } from '@core/notifications/toast.service';
import { CarPayload } from '@shared/models/car.model';
import { CarsApi } from './cars.api';

/** Saves the car form. On creation, the staged images are uploaded right after the car. */
@Injectable({ providedIn: 'root' })
export class CarEditor {
  private readonly api = inject(CarsApi);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly saving = signal(false);

  save(id: number | null, payload: CarPayload, images: File[] = []): void {
    this.saving.set(true);
    const saved$ =
      id === null
        ? this.api.create(payload).pipe(switchMap((car) => this.uploadAfterCreate(car.id, images)))
        : this.api.update(id, payload).pipe(map((car) => ({ carId: car.id, uploaded: true })));
    saved$.pipe(finalize(() => this.saving.set(false))).subscribe(({ carId, uploaded }) => {
      if (uploaded) {
        this.toast.success('Voiture enregistrée.');
        void this.router.navigate(['/admin/cars', carId]);
      } else {
        // the car exists but its images failed (already toasted): retry from the edit page
        this.toast.error('Voiture créée, mais ses images n’ont pas été envoyées. Réessayez ici.');
        void this.router.navigate(['/admin/cars', carId, 'edit']);
      }
    });
  }

  /** Always emits once the car exists, so a failed upload never leads to a duplicate car. */
  private uploadAfterCreate(carId: number, images: File[]) {
    if (!images.length) return of({ carId, uploaded: true });
    return this.api.uploadImages(carId, images).pipe(
      map(() => ({ carId, uploaded: true })),
      defaultIfEmpty({ carId, uploaded: false }),
    );
  }
}
