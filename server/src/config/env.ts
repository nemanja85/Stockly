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

const corsOriginSchema = z
  .string()
  .url()
  .refine(
    (value) => !value.endsWith('/'),
    'Must not include a trailing slash.',
  );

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

  // Number of reverse proxies in front of the API. Rate limits and the audit log use
  // the client IP, which is the proxy's own address unless this is set.
  TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(0),

  DATABASE_URL: z
    .string()
    .min(1, 'Is required.')
    .refine(
      isPostgresUrl,
      'Must be a PostgreSQL URL containing a host and database name.',
    ),
  CORS_ALLOWED_ORIGINS: z
    .string()
    .min(1, 'Is required.')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter((origin) => origin.length > 0)
        .map((origin) => {
          const result = corsOriginSchema.safeParse(origin);

          if (!result.success) {
            throw new Error(`Invalid CORS origin: ${origin}`);
          }

          return result.data;
        }),
    ),

  // SMTP connection URL. Development: smtp://localhost:1025 (Mailpit).
  // Production: your provider's SMTP, e.g. smtps://resend:API_KEY@smtp.resend.com:465
  // or smtp://TOKEN:TOKEN@smtp.postmarkapp.com:587.
  // When unset, emails are logged to the console in development and skipped in production.
  SMTP_URL: z.string().url().optional(),

  MAIL_FROM: z.string().min(1).default('Stockly <no-reply@stockly.local>'),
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
