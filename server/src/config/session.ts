import type { CookieOptions } from 'express';

const isProduction = process.env.NODE_ENV === 'production';

const configuredOrigin = process.env.CLIENT_ORIGIN;

if (!configuredOrigin) {
  throw new Error('CLIENT_ORIGIN environment variable is required.');
}

export const clientOrigin = new URL(configuredOrigin).origin;

export const sessionCookieName = isProduction
  ? '__Host-stockly-session'
  : 'stockly-session';

export const sessionCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax',
  path: '/',
};
