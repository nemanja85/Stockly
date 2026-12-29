import { Outlet } from '@tanstack/react-router';
import { useEffect } from 'react';
import { useThemeStore } from '../../stores/theme';
import { Notifications } from '../Notifications';
import { AppHeader } from './AppHeader';

export function AppLayout() {
  const theme = useThemeStore((state) => state.theme);

  useEffect(() => {
    const root = document.documentElement;

    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
  }, [theme]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-blue-600 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>

      <AppHeader />

      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Outlet />
      </main>

      <footer className="text-center border-t border-slate-200 dark:border-slate-800">
        <div className="mx-auto max-w-7xl px-4 py-4 text-lg text-slate-500 dark:text-slate-400 sm:px-6">
          Stockly · Product & Inventory Management
        </div>
      </footer>

      <Notifications />
    </div>
  );
}
