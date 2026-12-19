import type { Request, Response } from 'express';
import { rateLimit } from 'express-rate-limit';

import { recordAuditEvent } from '../features/audit/audit.service.ts';

const MINUTE_MS = 60 * 1000;

type LimiterOptions = {
  /** Identifies the limiter in the audit log. */
  name: string;
  windowMs: number;
  limit: number;
  message: string;
  /** Count only failed requests. */
  skipSuccessfulRequests?: boolean;
  /** Count per signed-in user instead of per IP. The route must run requireAuth first. */
  perUser?: boolean;
};

function createLimiter({ name, message, perUser = false, ...options }: LimiterOptions) {
  return rateLimit({
    ...options,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    ...(perUser && {
      keyGenerator: (_request: Request, response: Response) =>
        `user:${response.locals.user.id}`,
    }),
    handler: async (request, response) => {
      const { used, limit } = (
        request as Request & { rateLimit: { used: number; limit: number } }
      ).rateLimit;

      // Only the first blocked request is recorded, so a flood can't fill the audit log.
      if (used === limit + 1) {
        await recordAuditEvent(request, {
          action: 'RATE_LIMITED',
          userId: response.locals.user?.id,
          metadata: { limiter: name },
        });
      }

      response.status(429).json({
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message,
        },
      });
    },
  });
}

export const loginRateLimiter = createLimiter({
  name: 'login',
  windowMs: 15 * MINUTE_MS,
  limit: 5,
  skipSuccessfulRequests: true,
  message: 'Too many login attempts. Please try again later.',
});

// Limits bulk account creation and probing which emails are registered.
export const signUpRateLimiter = createLimiter({
  name: 'sign-up',
  windowMs: 60 * MINUTE_MS,
  limit: 10,
  message: 'Too many sign-up attempts. Please try again later.',
});

// Limits guessing the current password with a stolen session.
export const passwordChangeRateLimiter = createLimiter({
  name: 'password-change',
  windowMs: 15 * MINUTE_MS,
  limit: 5,
  skipSuccessfulRequests: true,
  perUser: true,
  message: 'Too many password change attempts. Please try again later.',
});

// Also limits how many confirmation emails one account can trigger, so successes count too.
export const emailChangeRateLimiter = createLimiter({
  name: 'email-change',
  windowMs: 15 * MINUTE_MS,
  limit: 5,
  perUser: true,
  message: 'Too many email change attempts. Please try again later.',
});

export const emailConfirmRateLimiter = createLimiter({
  name: 'email-confirm',
  windowMs: 15 * MINUTE_MS,
  limit: 10,
  skipSuccessfulRequests: true,
  perUser: true,
  message: 'Too many confirmation attempts. Please try again later.',
});
