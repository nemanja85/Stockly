import { Link, useCanGoBack, useRouter } from '@tanstack/react-router';
import { Button } from './Button';

type NotFoundPageProps = {
  title?: string;
  description?: string;
};

export function NotFoundPage({
  title = '404',
  description = 'The page you are looking for does not exist or has been moved.',
}: NotFoundPageProps) {
  const router = useRouter();
  const canGoBack = useCanGoBack();

  function handleGoBack() {
    canGoBack ? router.history.back() : void router.navigate({ to: '/', replace: true });
  }

  return (
    <section
      aria-labelledby="not-found-title"
      className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center"
    >
      <p className="text-sm font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">Error</p>

      <h1 id="not-found-title" className="mt-2 text-6xl font-bold text-slate-900 dark:text-white">
        {title}
      </h1>

      <p className="mt-4 max-w-md text-slate-600 dark:text-slate-400">{description}</p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex min-h-10 items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:bg-blue-600 dark:hover:bg-blue-500 dark:focus-visible:ring-offset-slate-950"
        >
          Back to dashboard
        </Link>

        <Button variant="secondary" onClick={handleGoBack}>
          Go back
        </Button>

        <Link
          to="/products"
          className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:focus-visible:ring-offset-slate-950"
        >
          View products
        </Link>
      </div>
    </section>
  );
}
