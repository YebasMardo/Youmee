import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const email = z
  .email()
  .max(255)
  .transform((v) => v.toLowerCase());

const newPassword = z
  .string()
  .min(8)
  .max(128) // ceiling: avoids hashing a giant string
  .regex(/[A-Z]/, 'At least one uppercase letter')
  .regex(/\d/, 'At least one digit');

// strictObject: unknown keys (e.g. "role") are rejected, never silently accepted
export const RegisterSchema = z.strictObject({
  email,
  password: newPassword,
  firstName: z.string().trim().min(2).max(100),
  lastName: z.string().trim().min(2).max(100),
  phone: z
    .string()
    .regex(/^\+?[\d\s-]{8,20}$/, 'Invalid phone number')
    .optional(),
});

export const LoginSchema = z.strictObject({
  email,
  password: z.string().min(1).max(128),
});

export const ChangePasswordSchema = z.strictObject({
  currentPassword: z.string().min(1).max(128),
  newPassword,
});

export const UpdateProfileSchema = z
  .strictObject({
    firstName: z.string().trim().min(2).max(100).optional(),
    lastName: z.string().trim().min(2).max(100).optional(),
    phone: z
      .string()
      .regex(/^\+?[\d\s-]{8,20}$/, 'Invalid phone number')
      .nullable()
      .optional(), // null removes the number
    email: email.optional(),
    currentPassword: z.string().min(1).max(128).optional(),
  })
  .refine((v) => !v.email || !!v.currentPassword, {
    message: 'The current password is required to change the email',
    path: ['currentPassword'],
  })
  .refine((v) => Object.keys(v).some((k) => k !== 'currentPassword'), {
    message: 'Nothing to update',
  });

export const DeleteAccountSchema = z.strictObject({
  password: z.string().min(1).max(128),
});

export class RegisterDto extends createZodDto(RegisterSchema) {}
export class LoginDto extends createZodDto(LoginSchema) {}
export class ChangePasswordDto extends createZodDto(ChangePasswordSchema) {}
export class UpdateProfileDto extends createZodDto(UpdateProfileSchema) {}
export class DeleteAccountDto extends createZodDto(DeleteAccountSchema) {}
