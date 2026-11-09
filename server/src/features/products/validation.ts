import { z } from 'zod';

export const createProductSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required.')
    .max(120, 'Name must contain at most 120 characters.'),

  sku: z
    .string()
    .trim()
    .min(1, 'SKU is required.')
    .max(64, 'SKU must contain at most 64 characters.')
    .regex(
      /^[A-Z0-9-]+$/,
      'SKU may contain only uppercase letters, digits, and hyphens.',
    )
    .transform((value) => value.toUpperCase()),

  category: z
    .string()
    .trim()
    .min(1, 'Category is required.')
    .max(80, 'Category must contain at most 80 characters.'),

  price: z
    .number()
    .nonnegative('Price must be zero or greater.')
    .max(9999999999.99, 'Price is too large.'),

  quantity: z
    .number()
    .int('Quantity must be an integer.')
    .min(0, 'Quantity cannot be negative.'),

  lowStockThreshold: z
    .number()
    .int('Low-stock threshold must be an integer.')
    .min(0, 'Low-stock threshold cannot be negative.'),
});
