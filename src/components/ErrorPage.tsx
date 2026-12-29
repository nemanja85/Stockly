import { useQueryClient } from '@tanstack/react-query';
import { Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router';

import { getErrorMessage } from '../lib/api-client';
import { Button } from './Button';

/** Shown when a page fails in a way it doesn't handle itself, instead of a blank screen. */
export function ErrorPage({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const queryClient = useQueryClient();

  async function handleRetry() {
    // Cached data may be what broke the page, so drop it and load everything again.
    queryClient.removeQueries();
    await router.invalidate();
    reset();
  }

  return (
    <section
      role="alert"
      aria-labelledby="error-page-title"
      className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center"
    >
      <p className="text-sm font-semibold uppercase tracking-widest text-red-600 dark:text-red-400">Error</p>

      <h1 id="error-page-title" className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
        Something went wrong
      </h1>

      <p className="mt-4 max-w-md text-slate-600 dark:text-slate-400">
        {getErrorMessage(error, 'This page ran into an unexpected problem.')}
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button onClick={() => void handleRetry()}>Try again</Button>

        <Link
          to="/"
          className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Back to dashboard
        </Link>
      </div>
    </section>
  );
}
