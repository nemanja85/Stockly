import { z } from 'zod';

function isPostgresUrl(value: string): boolean {
  try {
    const url = new URL(value);

    return (
      ['postgres:', 'postgresql:'].includes(url.protocol) &&
      url.hostname.length > 0 &&
      url.pathname.length > 1
    );
  } catch {
    return false;
  }
}

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),

  PORT: z
    .string()
    .regex(/^\d+$/, 'Must contain only digits.')
    .transform(Number)
    .pipe(
      z
        .number()
        .int()
        .min(1, 'Must be between 1 and 65535.')
        .max(65535, 'Must be between 1 and 65535.'),
    )
    .default(3000),

  DATABASE_URL: z
    .string()
    .min(1, 'Is required.')
    .refine(
      isPostgresUrl,
      'Must be a PostgreSQL URL containing a host and database name.',
    ),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  const invalidFields = [
    ...new Set(
      result.error.issues.map((issue) => issue.path.join('.')),
    ),
  ];

  console.error(
    [
      'Invalid server environment configuration.',
      ...invalidFields.map((field) => `- Check ${field}.`),
      'Check the environment variables provided to the server.',
    ].join('\n'),
  );

  process.exit(1);
}

export const env = Object.freeze(result.data);
