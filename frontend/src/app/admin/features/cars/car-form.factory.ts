import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { Car, CarCategory, CarPayload } from '@shared/models/car.model';

/** Form definition, kept out of the component. */
export function createCarForm(fb: NonNullableFormBuilder) {
  return fb.group({
    make: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(255)]],
    model: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(255)]],
    category: ['CITADINES' as CarCategory, [Validators.required]],
    description: ['', [Validators.maxLength(5000)]],
    pricePerDay: [null as number | null, [Validators.required, Validators.min(1)]],
    pricePerHour: [null as number | null, [Validators.required, Validators.min(1)]],
    pricePerDayWithDriver: [null as number | null, [Validators.min(1)]], // empty = no driver offered
    transmission: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
    fuelType: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
    mileage: [null as number | null, [Validators.min(0)]],
    year: [
      new Date().getFullYear() as number | null,
      [Validators.required, Validators.min(1900), Validators.max(2100)],
    ],
    isActive: [true],
  });
}

export type CarForm = ReturnType<typeof createCarForm>;
type CarFormValue = ReturnType<CarForm['getRawValue']>;

export function carToFormValue(car: Car): CarFormValue {
  return {
    make: car.make,
    model: car.model,
    category: car.category,
    description: car.description ?? '',
    pricePerDay: car.pricePerDay,
    pricePerHour: car.pricePerHour,
    pricePerDayWithDriver: car.pricePerDayWithDriver,
    transmission: car.transmission,
    fuelType: car.fuelType,
    mileage: car.mileage,
    year: car.year,
    isActive: car.isActive,
  };
}

/** Called only on a valid form, so the required numbers are present. */
export function formToPayload(v: CarFormValue): CarPayload {
  return {
    make: v.make.trim(),
    model: v.model.trim(),
    category: v.category,
    description: v.description.trim() || null,
    pricePerDay: v.pricePerDay!,
    pricePerHour: v.pricePerHour!,
    pricePerDayWithDriver: v.pricePerDayWithDriver,
    transmission: v.transmission.trim(),
    fuelType: v.fuelType.trim(),
    mileage: v.mileage,
    year: v.year!,
    isActive: v.isActive,
  };
}
