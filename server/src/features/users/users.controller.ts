import type { Request, Response } from 'express';

import { createUserRecord } from './users.service.ts';
import type { CreateUserInput } from './validation.ts';

export async function createUser(
  request: Request<unknown, unknown, CreateUserInput>,
  response: Response,
): Promise<void> {
  const user = await createUserRecord(request.body);

  response.status(201).json({
    data: user,
  });
}
