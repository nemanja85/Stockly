import { z } from 'zod';

export const passwordSchema = z
  .string()
  .min(8, 'Password must contain at least 8 characters.')
  .refine(
    (value) => Buffer.byteLength(value, 'utf8') <= 72,
    'Password must not exceed 72 bytes.',
  );

export const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required.')
    .max(120, 'Name must contain at most 120 characters.'),

  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('A valid email address is required.')
    .max(255, 'Email must contain at most 255 characters.'),

  password: passwordSchema,
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
