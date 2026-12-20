import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AccountRequestError, changePassword } from '../api';
import { ChangePasswordForm } from '../components/ChangePasswordForm';

vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  changePassword: vi.fn(),
}));

const changePasswordMock = vi.mocked(changePassword);

type User = ReturnType<typeof userEvent.setup>;

async function renderForm() {
  const rootRoute = createRootRoute();
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({ getParentRoute: () => rootRoute, path: '/settings', component: ChangePasswordForm }),
      createRoute({ getParentRoute: () => rootRoute, path: '/login', component: () => <p>Login page</p> }),
    ]),
    history: createMemoryHistory({ initialEntries: ['/settings'] }),
  });

  render(<RouterProvider router={router} />);
  await screen.findByRole('button', { name: 'Change password' });
}

const fields = {
  current: () => screen.getByLabelText(/current password/i),
  next: () => screen.getByLabelText(/^new password/i),
  confirm: () => screen.getByLabelText(/confirm new password/i),
};

async function fill(user: User, values: { current?: string; next?: string; confirm?: string } = {}) {
  const { current = 'old-password-1', next = 'new-password-2', confirm = next } = values;

  if (current) await user.type(fields.current(), current);
  if (next) await user.type(fields.next(), next);
  if (confirm) await user.type(fields.confirm(), confirm);
}

const submit = (user: User) => user.click(screen.getByRole('button', { name: 'Change password' }));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('ChangePasswordForm', () => {
  it('sends the current and new password', async () => {
    const user = userEvent.setup();
    changePasswordMock.mockResolvedValue();

    await renderForm();
    await fill(user);
    await submit(user);

    await waitFor(() =>
      expect(changePasswordMock).toHaveBeenCalledWith({
        currentPassword: 'old-password-1',
        newPassword: 'new-password-2',
      }),
    );
  });

  it('confirms the change and clears the fields', async () => {
    const user = userEvent.setup();
    changePasswordMock.mockResolvedValue();

    await renderForm();
    await fill(user);
    await submit(user);

    expect(await screen.findByRole('status')).toHaveTextContent(
      "Your password was changed. You've been signed out on all other devices.",
    );
    expect(fields.current()).toHaveValue('');
    expect(fields.next()).toHaveValue('');
    expect(fields.confirm()).toHaveValue('');
  });

  it('shows a loading state while saving', async () => {
    const user = userEvent.setup();
    changePasswordMock.mockReturnValue(new Promise(() => {}));

    await renderForm();
    await fill(user);
    await submit(user);

    expect(await screen.findByRole('button', { name: /changing password/i })).toBeDisabled();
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
      const user = userEvent.setup();

      await renderForm();
      await fill(user, values);
      await submit(user);

      expect(fields[field]()).toHaveAccessibleDescription(expect.stringContaining(message));
      expect(fields[field]()).toHaveAttribute('aria-invalid', 'true');
      expect(fields[field]()).toHaveFocus();
      expect(changePasswordMock).not.toHaveBeenCalled();
    });

    it('clears a field error once the field is edited', async () => {
      const user = userEvent.setup();

      await renderForm();
      await fill(user, { confirm: 'other-password' });
      await submit(user);
      await user.type(fields.confirm(), 'x');

      expect(screen.queryByText('Passwords do not match.')).not.toBeInTheDocument();
    });
  });

  describe('server errors', () => {
    it('marks the current password field when it is wrong', async () => {
      const user = userEvent.setup();
      changePasswordMock.mockRejectedValue(new AccountRequestError('Current password is incorrect.', 401));

      await renderForm();
      await fill(user);
      await submit(user);

      await waitFor(() => expect(fields.current()).toHaveAttribute('aria-invalid', 'true'));
      expect(fields.current()).toHaveAccessibleDescription('Current password is incorrect.');
      expect(fields.current()).toHaveFocus();
      expect(fields.next()).toHaveValue('new-password-2');
    });

    it('offers to log in again when the session has expired', async () => {
      const user = userEvent.setup();
      changePasswordMock.mockRejectedValue(new AccountRequestError('Invalid or expired session.', 401));

      await renderForm();
      await fill(user);
      await submit(user);

      expect(await screen.findByRole('alert')).toHaveTextContent('Your session has expired.');
      await user.click(screen.getByRole('link', { name: 'Log in again' }));
      expect(await screen.findByText('Login page')).toBeInTheDocument();
    });

    it('shows server validation errors on their fields', async () => {
      const user = userEvent.setup();
      changePasswordMock.mockRejectedValue(
        new AccountRequestError('Request body validation failed.', 400, {
          newPassword: 'New password must be different from the current password.',
        }),
      );

      await renderForm();
      await fill(user);
      await submit(user);

      await waitFor(() =>
        expect(fields.next()).toHaveAccessibleDescription(
          expect.stringContaining('New password must be different from the current password.'),
        ),
      );
    });

    it('shows other errors, such as rate limiting, in an alert', async () => {
      const user = userEvent.setup();
      changePasswordMock.mockRejectedValue(
        new AccountRequestError('Too many password change attempts. Please try again later.', 429),
      );

      await renderForm();
      await fill(user);
      await submit(user);

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Too many password change attempts. Please try again later.',
      );
    });
  });
});
