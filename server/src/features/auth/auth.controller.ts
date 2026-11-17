import type { Request, Response } from 'express';

import { loginUser } from './auth.service.ts';
import type { LoginInput } from './validation.ts';

export async function login(
  request: Request<unknown, unknown, LoginInput>,
  response: Response,
): Promise<void> {
  const result = await loginUser(request.body);

  response.status(200).json({
    data: result,
  });
}

export function logout(
  _request: Request,
  response: Response,
): void {
  response.status(204).end();
}
