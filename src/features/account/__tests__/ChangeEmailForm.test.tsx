import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithProviders } from '../../../test/render';
import { AccountRequestError, requestEmailChange } from '../api';
import { ChangeEmailForm } from '../components/ChangeEmailForm';

vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  requestEmailChange: vi.fn(),
}));

const requestMock = vi.mocked(requestEmailChange);

const email = () => screen.getByLabelText(/new email/i);
const password = () => screen.getByLabelText(/current password/i);

async function submitForm(newEmail = 'new@example.com', currentPassword = 'my-password') {
  const rendered = await renderWithProviders(<ChangeEmailForm currentEmail="ana@example.com" />);

  if (newEmail) await rendered.user.type(email(), newEmail);
  if (currentPassword) await rendered.user.type(password(), currentPassword);
  await rendered.user.click(screen.getByRole('button', { name: 'Send confirmation link' }));

  return rendered;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('ChangeEmailForm', () => {
  it('sends the email in lower case and says where the link went', async () => {
    requestMock.mockResolvedValue({ pendingEmail: 'new@example.com', expiresAt: '2026-12-23T12:00:00Z' });

    await submitForm('  New@Example.com ');

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('link to new@example.com'));
    expect(screen.getByRole('status')).toHaveTextContent('Open it within 1 hour');
    expect(screen.getByRole('status')).toHaveTextContent('your email stays ana@example.com');
    expect(requestMock).toHaveBeenCalledExactlyOnceWith({ newEmail: 'new@example.com', currentPassword: 'my-password' });
    expect(email()).toHaveValue('');
    expect(password()).toHaveValue('');
  });

  it('disables the form while sending', async () => {
    requestMock.mockReturnValue(new Promise(() => {}));

    await submitForm();

    expect(await screen.findByRole('button', { name: /sending link/i })).toBeDisabled();
    expect(email()).toBeDisabled();
  });

  it.each([
    ['an empty email', '', 'my-password', email, 'Enter a valid email address.'],
    ['an invalid email', 'not-an-email', 'my-password', email, 'Enter a valid email address.'],
    ['the current email', 'ANA@example.com', 'my-password', email, 'This is already your email.'],
    ['a missing password', 'new@example.com', '', password, 'Enter your current password.'],
  ])('rejects %s without calling the API', async (_case, newEmail, currentPassword, field, message) => {
    await submitForm(newEmail, currentPassword);

    expect(field()).toHaveAccessibleDescription(message);
    expect(field()).toHaveFocus();
    expect(requestMock).not.toHaveBeenCalled();
  });

  it.each([
    ['a wrong password', new AccountRequestError('Current password is incorrect.', 401), password],
    ['an email in use', new AccountRequestError('This email is already in use.', 409), email],
    [
      'a server validation error',
      new AccountRequestError('Request body validation failed.', 400, { newEmail: 'A valid email address is required.' }),
      email,
    ],
  ])('shows %s on its field and keeps the input', async (_case, error, field) => {
    requestMock.mockRejectedValue(error);

    await submitForm();

    const expected = Object.values(error.fieldErrors)[0] ?? error.message;
    await waitFor(() => expect(field()).toHaveAccessibleDescription(expected));
    expect(field()).toHaveFocus();
    expect(email()).toHaveValue('new@example.com');
  });

  it('offers to log in again and come back when the session has expired', async () => {
    requestMock.mockRejectedValue(new AccountRequestError('Invalid or expired session.', 401));

    await submitForm();

    expect(await screen.findByRole('link', { name: 'Log in again' })).toHaveAttribute(
      'href',
      '/login?redirect=%2Fsettings',
    );
  });

  it('shows other errors in an alert', async () => {
    requestMock.mockRejectedValue(new AccountRequestError('Too many email change attempts.', 429));

    await submitForm();

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many email change attempts.');
    expect(screen.queryByRole('status')).toBeEmptyDOMElement();
  });
});
