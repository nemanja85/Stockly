import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAuthStore } from '../../../stores/auth-store';
import { AccountRequestError, confirmEmailChange, requestEmailChange } from '../api';
import { ChangeEmailForm } from '../components/ChangeEmailForm';
import { ConfirmEmailChange } from '../components/ConfirmEmailChange';

vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  requestEmailChange: vi.fn(),
  confirmEmailChange: vi.fn(),
}));

const requestMock = vi.mocked(requestEmailChange);
const confirmMock = vi.mocked(confirmEmailChange);

const ana = { id: 'user-1', name: 'Ana', email: 'ana@example.com', role: 'USER' as const };

async function renderInRouter(content: ReactNode) {
  const rootRoute = createRootRoute();
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({ getParentRoute: () => rootRoute, path: '/', component: () => content }),
      createRoute({ getParentRoute: () => rootRoute, path: '/login', component: () => <p>Login page</p> }),
      createRoute({ getParentRoute: () => rootRoute, path: '/settings', component: () => <p>Settings page</p> }),
    ]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });

  await router.load();
  render(<RouterProvider router={router} />);

  return router;
}

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({ user: ana, isInitialized: true });
});

describe('ChangeEmailForm', () => {
  const email = () => screen.getByLabelText(/new email/i);
  const password = () => screen.getByLabelText(/current password/i);

  async function submitForm(newEmail = 'new@example.com', currentPassword = 'my-password') {
    const user = userEvent.setup();

    await renderInRouter(<ChangeEmailForm currentEmail={ana.email} />);
    if (newEmail) await user.type(email(), newEmail);
    if (currentPassword) await user.type(password(), currentPassword);
    await user.click(screen.getByRole('button', { name: 'Send confirmation link' }));
  }

  it('sends the normalised email and says where the link went', async () => {
    requestMock.mockResolvedValue({ pendingEmail: 'new@example.com', expiresAt: '2026-12-21T12:00:00Z' });

    await submitForm('New@Example.com');

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('link to new@example.com'));
    expect(screen.getByRole('status')).toHaveTextContent('your email stays ana@example.com');
    expect(requestMock).toHaveBeenCalledWith({ newEmail: 'new@example.com', currentPassword: 'my-password' });
    expect(email()).toHaveValue('');
    expect(password()).toHaveValue('');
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
      new AccountRequestError('Validation failed.', 400, { newEmail: 'Validation failed.' }),
      email,
    ],
  ])('shows %s on its field', async (_case, error, field) => {
    requestMock.mockRejectedValue(error);

    await submitForm();

    await waitFor(() => expect(field()).toHaveAccessibleDescription(error.message));
    expect(field()).toHaveFocus();
    expect(email()).toHaveValue('new@example.com');
  });

  it('offers to log in again when the session has expired', async () => {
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
  });
});

describe('ConfirmEmailChange', () => {
  const confirmButton = () => screen.getByRole('button', { name: 'Confirm new email' });

  it('does nothing until the user confirms', async () => {
    await renderInRouter(<ConfirmEmailChange token="abc" />);

    expect(confirmButton()).toBeInTheDocument();
    expect(confirmMock).not.toHaveBeenCalled();
  });

  it('confirms the token and updates the signed-in user', async () => {
    confirmMock.mockResolvedValue({ ...ana, email: 'new@example.com' });

    await renderInRouter(<ConfirmEmailChange token="abc" />);
    await userEvent.click(confirmButton());

    expect(await screen.findByRole('status')).toHaveTextContent('Your email is now new@example.com.');
    expect(confirmMock).toHaveBeenCalledExactlyOnceWith('abc');
    expect(useAuthStore.getState().user).toEqual({ ...ana, email: 'new@example.com' });
  });

  it('explains a missing token', async () => {
    await renderInRouter(<ConfirmEmailChange />);

    expect(screen.getByRole('alert')).toHaveTextContent('This confirmation link is incomplete.');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it.each([400, 409])('stops offering to confirm after a %i', async (status) => {
    confirmMock.mockRejectedValue(new AccountRequestError('This link does not work.', status));

    await renderInRouter(<ConfirmEmailChange token="abc" />);
    await userEvent.click(confirmButton());

    expect(await screen.findByRole('alert')).toHaveTextContent('This link does not work.');
    expect(screen.getByText(/logged in as ana@example.com/)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(useAuthStore.getState().user).toEqual(ana);
  });

  it('allows another try after a network error', async () => {
    confirmMock.mockRejectedValue(new AccountRequestError('Network error.', 0));

    await renderInRouter(<ConfirmEmailChange token="abc" />);
    await userEvent.click(confirmButton());

    expect(await screen.findByRole('alert')).toHaveTextContent('Network error.');
    expect(confirmButton()).toBeEnabled();
  });

  it('keeps the token when the session has expired', async () => {
    confirmMock.mockRejectedValue(new AccountRequestError('Invalid or expired session.', 401));

    const router = await renderInRouter(<ConfirmEmailChange token="abc" />);
    await userEvent.click(confirmButton());
    await userEvent.click(await screen.findByRole('link', { name: 'Log in again' }));

    await screen.findByText('Login page');
    expect(router.state.location.search).toEqual({ redirect: '/confirm-email?token=abc' });
  });
});
