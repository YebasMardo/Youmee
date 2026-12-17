import { BadRequestException } from '@nestjs/common';
import type { Car } from '../cars/entities/car.entity';
import { RateType } from './entities/reservation.entity';

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

export interface PriceInput {
  rateType: RateType;
  withDriver: boolean;
  startAt: Date;
  endAt: Date;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Price rules:
 *  - DAY  without driver: pricePerDay × days
 *  - DAY  with driver:    pricePerDayWithDriver × days (car must offer a driver)
 *  - HOUR: pricePerHour × hours, never with a driver (driver price is per day)
 * Any started day / hour is billed.
 */
export const computePrice = (
  car: Pick<Car, 'pricePerDay' | 'pricePerHour' | 'pricePerDayWithDriver'>,
  { rateType, withDriver, startAt, endAt }: PriceInput,
) => {
  const ms = endAt.getTime() - startAt.getTime();
  if (ms <= 0) throw new BadRequestException('endAt must be after startAt.');
  let unitPrice: number;
  let units: number;
  if (rateType === RateType.HOUR) {
    if (withDriver)
      throw new BadRequestException(
        'A driver is only available with the daily rate.',
      );
    unitPrice = car.pricePerHour;
    units = Math.ceil(ms / HOUR_MS);
  } else {
    if (withDriver && car.pricePerDayWithDriver == null)
      throw new BadRequestException('This car is not offered with a driver.');
    unitPrice = withDriver ? car.pricePerDayWithDriver! : car.pricePerDay;
    units = Math.ceil(ms / DAY_MS);
  }
  return { unitPrice, units, totalPrice: round2(unitPrice * units) };
};
