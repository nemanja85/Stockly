import { rateLimit } from 'express-rate-limit'

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'To many login attempts. Please try again after 5 minutes'
    }
  }
})
