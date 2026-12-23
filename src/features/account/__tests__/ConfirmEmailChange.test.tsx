import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Route as ConfirmEmailRoute } from '../../../routes/_protected/confirm-email';
import { useAuthStore } from '../../../stores/auth-store';
import { renderWithProviders } from '../../../test/render';
import { AccountRequestError, confirmEmailChange } from '../api';
import { ConfirmEmailChange } from '../components/ConfirmEmailChange';

vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  confirmEmailChange: vi.fn(),
}));

const confirmMock = vi.mocked(confirmEmailChange);

const ana = { id: 'user-1', name: 'Ana', email: 'ana@example.com', role: 'USER' as const };
const confirmButton = () => screen.getByRole('button', { name: 'Confirm new email' });

/** Opens the real confirmation route, as a link from the email would. */
function openLink(search: string) {
  return renderWithProviders(ConfirmEmailRoute.options.component!, {
    path: '/confirm-email',
    initialEntry: `/confirm-email${search}`,
    validateSearch: ConfirmEmailRoute.options.validateSearch as (search: Record<string, unknown>) => object,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({ user: ana, isInitialized: true });
});

describe('email confirmation page', () => {
  it('reads the token from the link and waits for the user to confirm', async () => {
    confirmMock.mockResolvedValue({ ...ana, email: 'new@example.com' });
    const { user } = await openLink('?token=abc-123_XYZ');

    expect(screen.getByRole('heading', { level: 1, name: 'Confirm your new email' })).toBeInTheDocument();
    expect(screen.getByText(/currently ana@example.com/)).toBeInTheDocument();
    expect(confirmMock).not.toHaveBeenCalled();

    await user.click(confirmButton());

    expect(confirmMock).toHaveBeenCalledExactlyOnceWith('abc-123_XYZ');
  });

  it.each(['', '?token=', '?other=1'])('explains an incomplete link (%j)', async (search) => {
    await openLink(search);

    expect(screen.getByRole('alert')).toHaveTextContent('This confirmation link is incomplete.');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('ConfirmEmailChange', () => {
  it('confirms, updates the signed-in user and links back to settings', async () => {
    confirmMock.mockResolvedValue({ ...ana, email: 'new@example.com' });
    const { user } = await renderWithProviders(<ConfirmEmailChange token="abc" />);

    await user.click(confirmButton());

    expect(await screen.findByRole('status')).toHaveTextContent('Your email is now new@example.com.');
    expect(useAuthStore.getState().user).toEqual({ ...ana, email: 'new@example.com' });

    await user.click(screen.getByRole('link', { name: 'Back to settings' }));
    expect(await screen.findByText('Settings page')).toBeInTheDocument();
  });

  it('disables the button while confirming', async () => {
    confirmMock.mockReturnValue(new Promise(() => {}));
    const { user } = await renderWithProviders(<ConfirmEmailChange token="abc" />);

    await user.click(confirmButton());

    expect(await screen.findByRole('button', { name: /confirming/i })).toBeDisabled();
  });

  it.each([
    [400, 'This confirmation link is invalid or has expired.'],
    [409, 'This email is already in use.'],
  ])('stops offering to confirm after a %i and leaves the user unchanged', async (status, message) => {
    confirmMock.mockRejectedValue(new AccountRequestError(message, status));
    const { user } = await renderWithProviders(<ConfirmEmailChange token="abc" />);

    await user.click(confirmButton());

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByText(/logged in as ana@example.com/)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(useAuthStore.getState().user).toEqual(ana);
  });

  it('lets the user try again after a network error', async () => {
    confirmMock.mockRejectedValueOnce(new AccountRequestError('Network error.', 0));
    confirmMock.mockResolvedValueOnce({ ...ana, email: 'new@example.com' });
    const { user } = await renderWithProviders(<ConfirmEmailChange token="abc" />);

    await user.click(confirmButton());
    expect(await screen.findByRole('alert')).toHaveTextContent('Network error.');

    await user.click(confirmButton());
    expect(await screen.findByRole('status')).toHaveTextContent('Your email is now new@example.com.');
    expect(confirmMock).toHaveBeenCalledTimes(2);
  });

  it('keeps the token when the session has expired', async () => {
    confirmMock.mockRejectedValue(new AccountRequestError('Invalid or expired session.', 401));
    const { user, router } = await renderWithProviders(<ConfirmEmailChange token="abc" />);

    await user.click(confirmButton());
    await user.click(await screen.findByRole('link', { name: 'Log in again' }));

    expect(await screen.findByText('Login page')).toBeInTheDocument();
    expect(router.state.location.search).toEqual({ redirect: '/confirm-email?token=abc' });
  });
});
