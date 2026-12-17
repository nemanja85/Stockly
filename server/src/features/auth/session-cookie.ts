import type { Response } from 'express';

import {
  sessionCookieName,
  sessionCookieOptions,
} from '../../config/session.ts';
import { verifyAccessToken } from '../../lib/jwt.ts';

export function setSessionCookie(response: Response, accessToken: string): void {
  const payload = verifyAccessToken(accessToken);

  response.cookie(sessionCookieName, accessToken, {
    ...sessionCookieOptions,
    expires: new Date(payload.exp * 1_000),
  });
}
