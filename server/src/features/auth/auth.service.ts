import bcrypt from 'bcrypt';

import { prisma } from '../../lib/prisma.ts';
import { ApiError } from '../../lib/api-error.ts';
import { signAccessToken } from '../../lib/jwt.ts';
import type { LoginInput } from './validation.ts';

export async function loginUser(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: {
      email: input.email,
    },
  });

  const isPasswordValid = user
    ? await bcrypt.compare(input.password, user.passwordHash)
    : false;

  if (!user || !isPasswordValid) {
    throw ApiError.unauthorized('Invalid email or password.');
  }

  const accessToken = signAccessToken({
    sub: user.id,
    role: user.role,
  });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    accessToken,
  };
}
