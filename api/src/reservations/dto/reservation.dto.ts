import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import { isoDate, paginationShape } from '../../common/helpers';
import { RateType, ReservationStatus } from '../entities/reservation.entity';

const MAX_DAYS = 365;

const period = {
  carId: z.number().int().positive(),
  startAt: isoDate,
  endAt: isoDate,
  rateType: z.enum(RateType).default(RateType.DAY),
  withDriver: z.boolean().default(false),
};

const validPeriod = (v: { startAt: Date; endAt: Date }) => v.endAt > v.startAt;
const notTooLong = (v: { startAt: Date; endAt: Date }) =>
  v.endAt.getTime() - v.startAt.getTime() <= MAX_DAYS * 86_400_000;

export const QuoteSchema = z
  .strictObject(period)
  .refine(validPeriod, {
    message: 'endAt must be after startAt',
    path: ['endAt'],
  })
  .refine(notTooLong, {
    message: `A reservation cannot exceed ${MAX_DAYS} days`,
    path: ['endAt'],
  });

export const CreateReservationSchema = z
  .strictObject({
    ...period,
    deliveryLocation: z.string().trim().min(2).max(255),
    notes: z.string().trim().max(2000).nullable().optional(),
  })
  .refine(validPeriod, {
    message: 'endAt must be after startAt',
    path: ['endAt'],
  })
  .refine(notTooLong, {
    message: `A reservation cannot exceed ${MAX_DAYS} days`,
    path: ['endAt'],
  });

/** Admin: status and logistics only; dates and price are never edited. */
export const UpdateReservationSchema = z
  .strictObject({
    status: z.enum(ReservationStatus).optional(),
    deliveryLocation: z.string().trim().min(2).max(255).optional(),
    notes: z.string().trim().max(2000).nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: 'Nothing to update',
  });

export const ListReservationsSchema = z.strictObject({
  status: z.enum(ReservationStatus).optional(),
  carId: z.coerce.number().int().positive().optional(),
  userId: z.coerce.number().int().positive().optional(),
  from: isoDate.optional(), // reservations ending after this date
  to: isoDate.optional(), // reservations starting before this date
  ...paginationShape,
});

export class QuoteDto extends createZodDto(QuoteSchema) {}
export class CreateReservationDto extends createZodDto(
  CreateReservationSchema,
) {}
export class UpdateReservationDto extends createZodDto(
  UpdateReservationSchema,
) {}
export class ListReservationsDto extends createZodDto(ListReservationsSchema) {}

/** What the customer may change on his own reservation. */
export const UpdateMyReservationSchema = z
  .strictObject({
    deliveryLocation: z.string().trim().min(2).max(255).optional(),
    notes: z.string().trim().max(2000).nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: 'Nothing to update',
  });

export class UpdateMyReservationDto extends createZodDto(
  UpdateMyReservationSchema,
) {}
