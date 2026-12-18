import { z } from 'zod';

export const passwordSchema = z
  .string()
  .min(8, 'Password must contain at least 8 characters.')
  .refine(
    (value) => Buffer.byteLength(value, 'utf8') <= 72,
    'Password must not exceed 72 bytes.',
  );

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('A valid email address is required.')
  .max(255, 'Email must contain at most 255 characters.');

export const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required.')
    .max(120, 'Name must contain at most 120 characters.'),

  email: emailSchema,

  password: passwordSchema,
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: passwordSchema,
  })
  .refine((value) => value.newPassword !== value.currentPassword, {
    path: ['newPassword'],
    message: 'New password must be different from the current password.',
  });

export const requestEmailChangeSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newEmail: emailSchema,
});

export const confirmEmailChangeSchema = z.object({
  token: z.string().trim().min(1, 'Token is required.').max(200, 'Token is invalid.'),
});

export type RequestEmailChangeInput = z.infer<typeof requestEmailChangeSchema>;
export type ConfirmEmailChangeInput = z.infer<typeof confirmEmailChangeSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
