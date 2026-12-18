import {
  assertHttpUrl,
  type EmailContent,
  formatDate,
  renderHtml,
} from './layout.ts';

const notYouAdvice =
  "If you didn't make this change, contact your Stockly administrator right away.";

/** Sent to the account's email after its password changes. */
export function passwordChangedEmail(input: {
  name: string;
  changedAt: Date;
}): EmailContent {
  const heading = 'Your password was changed';
  const paragraphs = [
    `Hi ${input.name},`,
    `The password for your Stockly account was changed on ${formatDate(input.changedAt)}.`,
    'All other sessions have been signed out.',
    notYouAdvice,
  ];

  return {
    subject: 'Your Stockly password was changed',
    text: paragraphs.join('\n\n'),
    html: renderHtml(heading, paragraphs),
  };
}

export function emailChangeNotificationEmail(input: {
  name: string;
  newEmail: string;
  requestedAt: Date;
}): EmailContent {
  const heading = 'Email change requested';
  const paragraphs = [
    `Hi ${input.name},`,
    `On ${formatDate(input.requestedAt)}, someone asked to change the email for your Stockly account to ${input.newEmail}.`,
    'The change takes effect only after the new address is confirmed. Until then, this address stays on your account.',
    "If you didn't ask for this, change your password and contact your Stockly administrator right away.",
  ];

  return {
    subject: 'Your Stockly email is being changed',
    text: paragraphs.join('\n\n'),
    html: renderHtml(heading, paragraphs),
  };
}

export function newEmailConfirmationEmail(input: {
  name: string;
  confirmUrl: string;
  expiresAt: Date;
}): EmailContent {
  const confirmUrl = assertHttpUrl(input.confirmUrl);
  const heading = 'Confirm your new email';
  const intro = `Hi ${input.name},`;
  const ask = 'Confirm this address to start using it for your Stockly account.';
  const expiry = `The link expires on ${formatDate(input.expiresAt)}.`;
  const ignore = "If you didn't ask for this, you can ignore this email and nothing will change.";

  return {
    subject: 'Confirm your new Stockly email',
    text: [intro, ask, `Confirm your email: ${confirmUrl}`, expiry, ignore].join('\n\n'),
    html: renderHtml(heading, [
      intro,
      ask,
      { button: { label: 'Confirm email', url: confirmUrl } },
      expiry,
      `If the button doesn't work, open this link: ${confirmUrl}`,
      ignore,
    ]),
  };
}
