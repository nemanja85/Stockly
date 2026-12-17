import bcrypt from 'bcrypt';

import { ApiError } from '../../lib/api-error.ts';
import { signAccessToken } from '../../lib/jwt.ts';
import { sendMail } from '../../lib/mailer.ts';
import { prisma } from '../../lib/prisma.ts';
import type { UserDto } from './types.ts';
import type { ChangePasswordInput, CreateUserInput } from './validation.ts';

const BCRYPT_SALT_ROUNDS = 10;

export async function createUserRecord(
  input: CreateUserInput,
): Promise<UserDto> {
  const existingUser = await prisma.user.findUnique({
    where: {
      email: input.email,
    },
  });

  if (existingUser) {
    throw ApiError.conflict('A user with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(
    input.password,
    BCRYPT_SALT_ROUNDS,
  );

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
    },
  });

  return serializeUser(user);
}

/**
 * Changes the password and revokes every existing session by bumping tokenVersion.
 * Returns a fresh token so the caller's own session stays signed in.
 */
export async function changePassword(
  userId: string,
  input: ChangePasswordInput,
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw ApiError.unauthorized('Invalid or expired session.');
  }

  const isPasswordValid = await bcrypt.compare(
    input.currentPassword,
    user.passwordHash,
  );

  if (!isPasswordValid) {
    throw ApiError.unauthorized('Current password is incorrect.');
  }

  const passwordHash = await bcrypt.hash(
    input.newPassword,
    BCRYPT_SALT_ROUNDS,
  );

  const changedAt = new Date();

  const updatedUser = await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      passwordChangedAt: changedAt,
      tokenVersion: { increment: 1 },
    },
  });

  // The change is already saved, so a mail failure is logged rather than returned.
  void sendPasswordChangedEmail(updatedUser, changedAt).catch((error: unknown) => {
    console.error('Failed to send password change email:', error);
  });

  return {
    accessToken: signAccessToken({
      sub: updatedUser.id,
      role: updatedUser.role,
      tokenVersion: updatedUser.tokenVersion,
    }),
  };
}

function sendPasswordChangedEmail(
  user: { name: string; email: string },
  changedAt: Date,
): Promise<void> {
  return sendMail({
    to: user.email,
    subject: 'Your Stockly password was changed',
    text: [
      `Hi ${user.name},`,
      '',
      `The password for your Stockly account was changed on ${changedAt.toUTCString()}.`,
      'All other sessions have been signed out.',
      '',
      "If you didn't make this change, contact your Stockly administrator right away.",
    ].join('\n'),
  });
}

function serializeUser(user: {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
  createdAt: Date;
  updatedAt: Date;
}): UserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
