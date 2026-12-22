import type { MailMessage } from '../../../src/lib/mailer.ts';

/** Every email the API tried to send during the current test. */
export const outbox: MailMessage[] = [];
