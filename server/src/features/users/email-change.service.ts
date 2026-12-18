import bcrypt from 'bcrypt';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

import { clientOrigin } from '../../config/session.ts';
import {
  emailChangeNotificationEmail,
  newEmailConfirmationEmail,
} from '../../emails/templates.ts';
import { Prisma } from '../../generated/prisma/client.ts';
import { ApiError } from '../../lib/api-error.ts';
import { sendMail } from '../../lib/mailer.ts';
import { prisma } from '../../lib/prisma.ts';
import type {
  ConfirmEmailChangeInput,
  RequestEmailChangeInput,
} from './validation.ts';

export const EMAIL_CHANGE_TOKEN_TTL_MS = 60 * 60 * 1000;

const emailTakenMessage = 'This email is already in use.';
const invalidTokenMessage = 'This confirmation link is invalid or has expired.';

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function hashesMatch(a: string, b: string): boolean {
  const left = Buffer.from(a, 'hex');
  const right = Buffer.from(b, 'hex');

  return left.length === right.length && timingSafeEqual(left, right);
}

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}

/**
 * Throws 409 when the address belongs to another account, or another account is
 * still waiting to confirm it. Expired claims by other accounts are released.
 */
async function assertEmailAvailable(email: string, userId: string): Promise<void> {
  const owner = await prisma.user.findUnique({ where: { email } });

  if (owner) {
    throw ApiError.conflict(emailTakenMessage);
  }

  const claimant = await prisma.user.findUnique({ where: { pendingEmail: email } });

  if (!claimant || claimant.id === userId) {
    return;
  }

  const isClaimActive =
    claimant.emailChangeExpiresAt !== null &&
    claimant.emailChangeExpiresAt.getTime() > Date.now();

  if (isClaimActive) {
    throw ApiError.conflict(emailTakenMessage);
  }

  await prisma.user.updateMany({
    where: { id: claimant.id, pendingEmail: email },
    data: {
      pendingEmail: null,
      emailChangeTokenHash: null,
      emailChangeExpiresAt: null,
    },
  });
}

/**
 * Starts an email change: stores the pending address with a hashed one-hour token,
 * emails the confirmation link to the new address and a notice to the current one.
 */
export async function requestEmailChange(
  userId: string,
  input: RequestEmailChangeInput,
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });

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

  if (input.newEmail === user.email) {
    throw ApiError.validation('New email must be different from the current email.', [
      { path: 'newEmail', message: 'New email must be different from the current email.' },
    ]);
  }

  await assertEmailAvailable(input.newEmail, user.id);

  const token = randomBytes(32).toString('base64url');
  const requestedAt = new Date();
  const expiresAt = new Date(requestedAt.getTime() + EMAIL_CHANGE_TOKEN_TTL_MS);

  try {
    // A new request replaces any earlier one, so older links stop working.
    await prisma.user.update({
      where: { id: user.id },
      data: {
        pendingEmail: input.newEmail,
        emailChangeTokenHash: hashToken(token),
        emailChangeExpiresAt: expiresAt,
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw ApiError.conflict(emailTakenMessage);
    }

    throw error;
  }

  const confirmUrl = new URL('/confirm-email', clientOrigin);
  confirmUrl.searchParams.set('token', token);

  // Without this email the change can't be confirmed, so a send failure is returned.
  await sendMail({
    to: input.newEmail,
    ...newEmailConfirmationEmail({
      name: user.name,
      confirmUrl: confirmUrl.toString(),
      expiresAt,
    }),
  });

  void sendMail({
    to: user.email,
    ...emailChangeNotificationEmail({
      name: user.name,
      newEmail: input.newEmail,
      requestedAt,
    }),
  }).catch((error: unknown) => {
    console.error('Failed to send email change notification:', error);
  });

  return { pendingEmail: input.newEmail, expiresAt };
}

/** Activates the pending email when the token matches the signed-in user and hasn't expired. */
export async function confirmEmailChange(
  userId: string,
  input: ConfirmEmailChangeInput,
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) {
    throw ApiError.unauthorized('Invalid or expired session.');
  }

  const { pendingEmail, emailChangeTokenHash, emailChangeExpiresAt } = user;

  if (
    !pendingEmail ||
    !emailChangeTokenHash ||
    !emailChangeExpiresAt ||
    !hashesMatch(hashToken(input.token), emailChangeTokenHash)
  ) {
    throw ApiError.validation(invalidTokenMessage);
  }

  if (emailChangeExpiresAt.getTime() <= Date.now()) {
    await clearPendingEmail(user.id);
    throw ApiError.validation(invalidTokenMessage);
  }

  try {
    // Matching on the token hash makes the link single-use under concurrent requests.
    const updatedUser = await prisma.user.update({
      where: { id: user.id, emailChangeTokenHash },
      data: {
        email: pendingEmail,
        pendingEmail: null,
        emailChangeTokenHash: null,
        emailChangeExpiresAt: null,
      },
    });

    return updatedUser;
  } catch (error) {
    if (isUniqueViolation(error)) {
      // Someone registered the address after the request was made.
      await clearPendingEmail(user.id);
      throw ApiError.conflict(emailTakenMessage);
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      throw ApiError.validation(invalidTokenMessage);
    }

    throw error;
  }
}

async function clearPendingEmail(userId: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: {
      pendingEmail: null,
      emailChangeTokenHash: null,
      emailChangeExpiresAt: null,
    },
  });
}
