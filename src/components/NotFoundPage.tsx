import { Link, useNavigate } from '@tanstack/react-router';

type NotFoundPageProps = {
  title?: string;
  description?: string;
};

export function NotFoundPage({
  title = '404',
  description = 'The page you are looking for does not exist or has been moved.',
}: NotFoundPageProps) {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">Error</p>

      <h1 className="mt-2 text-6xl font-bold text-slate-900 dark:text-white">{title}</h1>

      <p className="mt-4 max-w-md text-slate-600 dark:text-slate-400">{description}</p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          Back to dashboard
        </Link>

        <button
          type="button"
          onClick={() => navigate({ to: -1 })}
          className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Go back
        </button>

        <Link
          to="/products"
          className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          View products
        </Link>
      </div>
    </div>
  );
}
