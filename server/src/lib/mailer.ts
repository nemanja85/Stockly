import nodemailer, { type Transporter } from 'nodemailer';

import { env } from '../config/env.ts';

import type { EmailContent } from '../emails/layout.ts';

export type MailMessage = EmailContent & {
  to: string;
};

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!env.SMTP_URL) {
    return null;
  }

  transporter ??= nodemailer.createTransport(env.SMTP_URL);

  return transporter;
}

export async function sendMail(message: MailMessage): Promise<void> {
  const transport = getTransporter();

  if (!transport) {
    if (env.NODE_ENV === 'production') {
      console.warn(`SMTP_URL is not set; email "${message.subject}" was not sent.`);
    } else {
      console.info(`[mail] To: ${message.to}\nSubject: ${message.subject}\n\n${message.text}`);
    }

    return;
  }

  await transport.sendMail({ from: env.MAIL_FROM, ...message });
}
