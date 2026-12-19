import type { Request } from 'express';

import type { AuditAction } from '../../generated/prisma/client.ts';
import { ApiError } from '../../lib/api-error.ts';
import { prisma } from '../../lib/prisma.ts';

const MAX_USER_AGENT_LENGTH = 512;

export type AuditEvent = {
  action: AuditAction;
  userId?: string | null;
  /** Never put passwords, tokens or hashes here. */
  metadata?: Record<string, string>;
};

/**
 * Records a security event. A failed write is logged and never thrown,
 * so an audit problem can't block logins or account changes.
 */
export async function recordAuditEvent(
  request: Pick<Request, 'ip' | 'get'>,
  { action, userId, metadata }: AuditEvent,
): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        action,
        userId: userId ?? null,
        ipAddress: request.ip ?? null,
        userAgent: request.get('User-Agent')?.slice(0, MAX_USER_AGENT_LENGTH) ?? null,
        metadata,
      },
    });
  } catch (error) {
    console.error(`Failed to record audit event ${action}:`, error);
  }
}

/** Short, safe reason for a failed action. */
export function auditFailureReason(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Unexpected error.';
}
