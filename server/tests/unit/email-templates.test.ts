import { describe, expect, it } from 'vitest';

import { escapeHtml } from '../../src/emails/layout.ts';
import {
  emailChangeNotificationEmail,
  newEmailConfirmationEmail,
  passwordChangedEmail,
} from '../../src/emails/templates.ts';

const at = new Date('2026-12-18T09:30:00Z');
const hostileName = '<script>alert(1)</script> & "Ana"';

describe('escapeHtml', () => {
  it('escapes characters that could break out of text or attributes', () => {
    expect(escapeHtml(`<a href="x" onclick='y'>&</a>`)).toBe(
      '&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;&lt;/a&gt;',
    );
  });
});

describe('passwordChangedEmail', () => {
  it('names the user and the time in both versions', () => {
    const email = passwordChangedEmail({ name: 'Ana', changedAt: at });

    expect(email.subject).toBe('Your Stockly password was changed');
    for (const body of [email.text, email.html]) {
      expect(body).toContain('Ana');
      expect(body).toContain('Fri, 18 Dec 2026 09:30:00 GMT');
      expect(body).toContain('All other sessions have been signed out.');
    }
  });
});

describe('emailChangeNotificationEmail', () => {
  it('tells the current address which address was requested', () => {
    const email = emailChangeNotificationEmail({ name: 'Ana', newEmail: 'new@example.com', requestedAt: at });

    expect(email.subject).toBe('Your Stockly email is being changed');
    expect(email.text).toContain('new@example.com');
    expect(email.html).toContain('new@example.com');
    expect(email.text).toContain('change your password');
  });
});

describe('newEmailConfirmationEmail', () => {
  const confirmUrl = 'https://stockly.example/confirm-email?token=abc123&x=1';

  it('includes the confirmation link and expiry', () => {
    const email = newEmailConfirmationEmail({ name: 'Ana', confirmUrl, expiresAt: at });

    expect(email.subject).toBe('Confirm your new Stockly email');
    expect(email.text).toContain(confirmUrl);
    expect(email.html).toContain('href="https://stockly.example/confirm-email?token=abc123&amp;x=1"');
    expect(email.text).toContain('Fri, 18 Dec 2026 09:30:00 GMT');
  });

  it.each(['javascript:alert(1)', 'data:text/html,hi', '/confirm-email?token=abc'])(
    'refuses a link that is not absolute http(s): %s',
    (badUrl) => {
      expect(() => newEmailConfirmationEmail({ name: 'Ana', confirmUrl: badUrl, expiresAt: at })).toThrow();
    },
  );
});

describe('all templates', () => {
  const emails = [
    passwordChangedEmail({ name: hostileName, changedAt: at }),
    emailChangeNotificationEmail({ name: hostileName, newEmail: '"><img src=x>@evil.test', requestedAt: at }),
    newEmailConfirmationEmail({ name: hostileName, confirmUrl: 'https://stockly.example/c?t=1', expiresAt: at }),
  ];

  it.each(emails.map((email) => [email.subject, email]))('escapes user input in the HTML of "%s"', (_subject, email) => {
    expect(email.html).not.toContain('<script>');
    expect(email.html).not.toContain('<img');
    expect(email.html).toContain('&lt;script&gt;');
  });
});
