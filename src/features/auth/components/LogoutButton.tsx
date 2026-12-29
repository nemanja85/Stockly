import { useNavigate } from '@tanstack/react-router';

import { Button } from '../../../components/Button';
import { getErrorMessage } from '../../../lib/api-client';
import { useAuthStore } from '../../../stores/auth-store';
import { notify } from '../../../stores/notifications';

export function LogoutButton() {
  const navigate = useNavigate();

  const logout = useAuthStore((state) => state.logout);
  const isLoggingIn = useAuthStore((state) => state.isLoggingIn);
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);

  async function handleLogout() {
    if (isLoggingIn || isLoggingOut) {
      return;
    }

    try {
      await logout();
    } catch (error) {
      // You are still logged in, so say so instead of failing silently.
      notify(`Couldn't log out. ${getErrorMessage(error)}`);
      return;
    }

    await navigate({
      to: '/login',
      replace: true,
    });
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleLogout}
      isLoading={isLoggingOut}
      loadingText="Logging out..."
      disabled={isLoggingIn}
    >
      Log out
    </Button>
  );
}
