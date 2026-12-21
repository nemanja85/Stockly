import { createFileRoute } from '@tanstack/react-router';

import { LoginForm } from '../features/auth/components/LoginForm';

type LoginSearch = {
  redirect?: string;
};

export const Route = createFileRoute('/login')({
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    redirect: typeof search.redirect === 'string' ? search.redirect : undefined,
  }),
  component: LoginPage,
});

function LoginPage() {
  const { redirect } = Route.useSearch();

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

        <LoginForm redirectTo={redirect} />
      </section>
    </main>
  );
}
