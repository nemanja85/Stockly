import { createFileRoute } from '@tanstack/react-router';

import { LoginForm } from '../features/auth/components/LoginForm';
import { SESSION_EXPIRED_REASON } from '../lib/error-handling';

type LoginSearch = {
  redirect?: string;
  /** Why the user was sent here, e.g. their session ended. */
  reason?: string;
};

export const Route = createFileRoute('/login')({
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    redirect: typeof search.redirect === 'string' ? search.redirect : undefined,
    reason: typeof search.reason === 'string' ? search.reason : undefined,
  }),
  component: LoginPage,
});

function LoginPage() {
  const { redirect, reason } = Route.useSearch();

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 dark:bg-slate-950">
      <section
        aria-labelledby="login-heading"
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8"
      >
        <div className="mb-8">
          <p className="text-sm font-semibold text-blue-600 dark:text-blue-400">Stockly</p>

          <h1 id="login-heading" className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Welcome back
          </h1>

          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Log in to manage your inventory.</p>
        </div>

        {reason === SESSION_EXPIRED_REASON && (
          <p
            role="status"
            className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
          >
            Your session has expired. Log in again to continue where you left off.
          </p>
        )}

        <LoginForm redirectTo={redirect} />
      </section>
    </main>
  );
}
