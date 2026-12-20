import { Link } from '@tanstack/react-router';

import { LogoutButton } from '../../features/auth/components/LogoutButton';
import { useAuthStore } from '../../stores/auth-store';

export function UserMenu() {
  const user = useAuthStore((state) => state.user);

  if (!user) {
    return null;
  }

  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="hidden min-w-0 sm:block">
        <p className="max-w-40 truncate text-sm font-medium text-slate-900 dark:text-slate-100">{user.name}</p>
      </div>

      <Link
        to="/settings"
        className="shrink-0 rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-300 dark:hover:bg-slate-800"
        activeProps={{ 'aria-current': 'page' }}
      >
        Settings
      </Link>

      <div className="shrink-0">
        <LogoutButton />
      </div>
    </div>
  );
}
