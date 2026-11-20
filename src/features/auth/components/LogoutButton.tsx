import { useNavigate } from '@tanstack/react-router';

import { Button } from '../../../components/Button';
import { useAuthStore } from '../../../stores/auth-store';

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
  } catch {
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
