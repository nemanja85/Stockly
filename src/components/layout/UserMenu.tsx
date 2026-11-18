import { LogoutButton } from '../../features/auth/components/LogoutButton';
import { useAuthStore } from '../../stores/auth-store';

export function UserMenu() {
  const user = useAuthStore((state) => state.user);

  if (!user) {
    return null;
  }

  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="min-w-0 text-right">
        <p className="max-w-40 truncate text-sm font-medium text-slate-900 dark:text-slate-100">{user.name}</p>

        <p className="hidden max-w-48 truncate text-xs text-slate-500 dark:text-slate-400 sm:block">{user.email}</p>
      </div>

      <div className="shrink-0">
        <LogoutButton />
      </div>
    </div>
  );
}
