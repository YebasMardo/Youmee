import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import { paginationShape } from '../../common/helpers';

export const CreateContactSchema = z.strictObject({
  name: z.string().trim().min(2).max(100),
  email: z
    .email()
    .max(255)
    .transform((v) => v.toLowerCase()),
  phone: z
    .string()
    .regex(/^\+?[\d\s-]{8,20}$/, 'Invalid phone number')
    .optional(),
  message: z.string().trim().min(10).max(3000),
  carSlug: z.string().trim().max(255).optional(),
});

export const ListMessagesSchema = z.strictObject({
  isRead: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  ...paginationShape,
});

export const UpdateMessageSchema = z.strictObject({ isRead: z.boolean() });

export class CreateContactDto extends createZodDto(CreateContactSchema) {}
export class ListMessagesDto extends createZodDto(ListMessagesSchema) {}
export class UpdateMessageDto extends createZodDto(UpdateMessageSchema) {}
