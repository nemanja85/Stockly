import { Link, useRouterState } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useAuthStore } from '../../stores/auth-store';
import { Button } from '../Button';
import { AppNavigation } from './AppNavigation';
import { ThemeToggle } from './ThemeToggle';
import { UserMenu } from './UserMenu';

export function AppHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  const user = useAuthStore((state) => state.user);
  const canCreateProduct = user?.role === 'ADMIN';

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link
          to="/"
          onClick={() => setMenuOpen(false)}
          className="rounded text-xl font-bold tracking-tight text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-white"
        >
          Stockly
        </Link>

        <AppNavigation className="hidden items-center gap-2 md:flex" />

        <div className="flex items-center gap-2">
          {canCreateProduct && (
            <Link
              to="/products/new"
              onClick={() => setMenuOpen(false)}
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:bg-blue-600 dark:hover:bg-blue-500 dark:focus-visible:ring-offset-slate-900 sm:px-4"
            >
              Add product
            </Link>
          )}

          <Button
            variant="secondary"
            size="icon"
            className="md:hidden"
            onClick={() => setMenuOpen((current) => !current)}
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
          >
            <svg
              aria-hidden="true"
              focusable="false"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              className="h-5 w-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d={menuOpen ? 'M6 6l12 12M6 18 18 6' : 'M4 6h16M4 12h16M4 18h16'}
              />
            </svg>
          </Button>

          <UserMenu />
          <ThemeToggle />
        </div>
      </div>

      <div
        hidden={!menuOpen}
        className="border-t border-slate-200 px-4 py-3 dark:border-slate-800 md:hidden"
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setMenuOpen(false);
          }
        }}
      >
        <AppNavigation id="mobile-navigation" className="flex flex-col gap-1" onNavigate={() => setMenuOpen(false)} />
      </div>
    </header>
  );
}
