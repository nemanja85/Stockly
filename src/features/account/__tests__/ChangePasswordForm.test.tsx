import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Route as SettingsRoute } from '../../../routes/_protected/settings';
import { useAuthStore } from '../../../stores/auth-store';
import { renderWithProviders } from '../../../test/render';
import { AccountRequestError, changePassword } from '../api';
import { ChangePasswordForm } from '../components/ChangePasswordForm';

vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  changePassword: vi.fn(),
  requestEmailChange: vi.fn(),
}));

const changePasswordMock = vi.mocked(changePassword);

const fields = {
  current: () => screen.getByLabelText(/current password/i),
  next: () => screen.getByLabelText(/^new password/i),
  confirm: () => screen.getByLabelText(/confirm new password/i),
};

async function renderForm() {
  const rendered = await renderWithProviders(<ChangePasswordForm />);

  async function fill(values: { current?: string; next?: string; confirm?: string } = {}) {
    const { current = 'old-password-1', next = 'new-password-2', confirm = next } = values;

    if (current) await rendered.user.type(fields.current(), current);
    if (next) await rendered.user.type(fields.next(), next);
    if (confirm) await rendered.user.type(fields.confirm(), confirm);
  }

  const submit = () => rendered.user.click(screen.getByRole('button', { name: 'Change password' }));

  return { ...rendered, fill, submit };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('settings page', () => {
  it('shows the account and both forms', async () => {
    useAuthStore.setState({
      user: { id: 'user-1', name: 'Ana', email: 'ana@example.com', role: 'USER' },
      isInitialized: true,
    });

    await renderWithProviders(SettingsRoute.options.component!, { path: '/settings' });

    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Account' })).toHaveTextContent('ana@example.com');
    expect(screen.getByRole('region', { name: 'Change email' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Change password' })).toBeInTheDocument();
  });
});

describe('ChangePasswordForm', () => {
  it('sends the current and new password, then confirms and clears the form', async () => {
    changePasswordMock.mockResolvedValue();
    const { fill, submit } = await renderForm();

    await fill();
    await submit();

    expect(await screen.findByRole('status')).toHaveTextContent(
      "Your password was changed. You've been signed out on all other devices.",
    );
    expect(changePasswordMock).toHaveBeenCalledExactlyOnceWith({
      currentPassword: 'old-password-1',
      newPassword: 'new-password-2',
    });
    expect(fields.current()).toHaveValue('');
    expect(fields.next()).toHaveValue('');
    expect(fields.confirm()).toHaveValue('');
  });

  it('disables the form while saving', async () => {
    changePasswordMock.mockReturnValue(new Promise(() => {}));
    const { fill, submit } = await renderForm();

    await fill();
    await submit();

    expect(await screen.findByRole('button', { name: /changing password/i })).toBeDisabled();
    expect(fields.current()).toBeDisabled();
  });

  describe('validation', () => {
    it.each([
      ['an empty current password', { current: '' }, 'current', 'Enter your current password.'],
      ['a short new password', { next: 'short' }, 'next', 'Use at least 8 characters.'],
      ['a new password over 72 bytes', { next: 'ž'.repeat(37) }, 'next', 'Password must not exceed 72 bytes.'],
      [
        'a new password equal to the current one',
        { current: 'same-password', next: 'same-password' },
        'next',
        'Choose a password different from your current one.',
      ],
      ['a confirmation that does not match', { confirm: 'other-password' }, 'confirm', 'Passwords do not match.'],
    ] as const)('rejects %s without calling the API', async (_case, values, field, message) => {
      const { fill, submit } = await renderForm();

      await fill(values);
      await submit();

      expect(fields[field]()).toHaveAccessibleDescription(expect.stringContaining(message));
      expect(fields[field]()).toHaveAttribute('aria-invalid', 'true');
      expect(fields[field]()).toHaveFocus();
      expect(changePasswordMock).not.toHaveBeenCalled();
    });

    it('clears a field error once the field is edited', async () => {
      const { fill, submit, user } = await renderForm();

      await fill({ confirm: 'other-password' });
      await submit();
      await user.type(fields.confirm(), 'x');

      expect(screen.queryByText('Passwords do not match.')).not.toBeInTheDocument();
    });
  });

  describe('server errors', () => {
    it('marks the current password when it is wrong and keeps the new one', async () => {
      changePasswordMock.mockRejectedValue(new AccountRequestError('Current password is incorrect.', 401));
      const { fill, submit } = await renderForm();

      await fill();
      await submit();

      await waitFor(() => expect(fields.current()).toHaveAccessibleDescription('Current password is incorrect.'));
      expect(fields.current()).toHaveFocus();
      expect(fields.next()).toHaveValue('new-password-2');
    });

    it('offers to log in again and come back when the session has expired', async () => {
      changePasswordMock.mockRejectedValue(new AccountRequestError('Invalid or expired session.', 401));
      const { fill, submit, user, router } = await renderForm();

      await fill();
      await submit();
      await user.click(await screen.findByRole('link', { name: 'Log in again' }));

      expect(await screen.findByText('Login page')).toBeInTheDocument();
      expect(router.state.location.search).toEqual({ redirect: '/settings' });
    });

    it('shows server validation errors on their fields', async () => {
      changePasswordMock.mockRejectedValue(
        new AccountRequestError('Request body validation failed.', 400, {
          newPassword: 'New password must be different from the current password.',
        }),
      );
      const { fill, submit } = await renderForm();

      await fill();
      await submit();

      await waitFor(() =>
        expect(fields.next()).toHaveAccessibleDescription(
          expect.stringContaining('New password must be different from the current password.'),
        ),
      );
    });

    it.each([
      ['rate limiting', new AccountRequestError('Too many password change attempts. Please try again later.', 429)],
      ['a network error', new AccountRequestError('Network error. Check your connection and try again.', 0)],
    ])('shows %s in an alert', async (_case, error) => {
      changePasswordMock.mockRejectedValue(error);
      const { fill, submit } = await renderForm();

      await fill();
      await submit();

      expect(await screen.findByRole('alert')).toHaveTextContent(error.message);
      expect(screen.getByRole('button', { name: 'Change password' })).toBeEnabled();
    });
  });
});
