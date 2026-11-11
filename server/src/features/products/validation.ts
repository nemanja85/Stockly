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

export const updateProductSchema = createProductSchema.partial();

export const productListQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .max(100, 'Search must contain at most 100 characters.')
    .optional(),

  sortBy: z
    .enum(['name', 'sku', 'category', 'quantity', 'price', 'createdAt'])
    .default('createdAt'),

  sortDirection: z.enum(['asc', 'desc']).default('desc'),

  page: z.coerce
    .number()
    .int('Page must be an integer.')
    .min(1, 'Page must be at least 1.')
    .default(1),

  pageSize: z.coerce
    .number()
    .int('Page size must be an integer.')
    .min(1, 'Page size must be at least 1.')
    .max(100, 'Page size must be at most 100.')
    .default(10),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductListQuery = z.infer<typeof productListQuerySchema>;
