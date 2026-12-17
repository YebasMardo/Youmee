import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import { isoDate, paginationShape } from '../../common/helpers';
import { CarCategory } from '../entities/car.entity';

const price = z.number().positive().max(1_000_000);

export const CreateCarSchema = z.strictObject({
  make: z.string().trim().min(2).max(255),
  model: z.string().trim().min(2).max(255),
  category: z.enum(CarCategory),
  description: z.string().trim().max(5000).nullable().optional(),
  pricePerDay: price,
  pricePerHour: price,
  pricePerDayWithDriver: price.nullable().optional(), // null = no driver offered
  transmission: z.string().trim().min(2).max(50),
  fuelType: z.string().trim().min(2).max(50),
  mileage: z.number().int().min(0).nullable().optional(),
  year: z.number().int().min(1900).max(2100),
  isActive: z.boolean().default(true),
});

/** All fields optional: used by PATCH. */
export const UpdateCarSchema = CreateCarSchema.partial();

export const ListCarsSchema = z
  .strictObject({
    category: z.enum(CarCategory).optional(),
    minPrice: z.coerce.number().min(0).optional(), // on pricePerDay
    maxPrice: z.coerce.number().min(0).optional(),
    transmission: z.string().max(50).optional(),
    fuelType: z.string().max(50).optional(),
    q: z.string().trim().max(100).optional(), // make / model
    withDriver: z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .optional(), // only cars offering a driver
    availableFrom: isoDate.optional(),
    availableTo: isoDate.optional(),
    sort: z.enum(['newest', 'price_asc', 'price_desc']).default('newest'),
    ...paginationShape,
  })
  .refine((v) => !v.availableFrom === !v.availableTo, {
    message: 'availableFrom and availableTo must be given together',
    path: ['availableTo'],
  })
  .refine(
    (v) =>
      !v.availableFrom || !v.availableTo || v.availableTo > v.availableFrom,
    {
      message: 'availableTo must be after availableFrom',
      path: ['availableTo'],
    },
  );

export const ReorderImagesSchema = z.strictObject({
  imageIds: z.array(z.number().int().positive()).min(1).max(10),
});

export class CreateCarDto extends createZodDto(CreateCarSchema) {}
export class UpdateCarDto extends createZodDto(UpdateCarSchema) {}
export class ListCarsDto extends createZodDto(ListCarsSchema) {}
export class ReorderImagesDto extends createZodDto(ReorderImagesSchema) {}
