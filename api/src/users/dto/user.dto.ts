import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import { paginationShape } from '../../common/helpers';
import { Role } from '../entities/user.entity';

export const ListUsersSchema = z.strictObject({
  q: z.string().trim().max(100).optional(), // name / email
  role: z.enum(Role).optional(),
  isActive: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  ...paginationShape,
});

export const UpdateUserSchema = z
  .strictObject({
    role: z.enum(Role).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update' });

export class ListUsersDto extends createZodDto(ListUsersSchema) {}
export class UpdateUserDto extends createZodDto(UpdateUserSchema) {}
