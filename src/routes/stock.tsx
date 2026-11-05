import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';

import { Button } from '../components/Button';
import { fetchProducts } from '../features/products/api';
import { StockTable } from '../features/stock/StockTable';

export const Route = createFileRoute('/stock')({
  component: StockPage,
});

function StockPage() {
  const {
    data: products,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['products'],
    queryFn: fetchProducts,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Stock & Inventory</h1>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Track quantities, inventory value, and products needing restock.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={() => void refetch()} isLoading={isFetching} loadingText="Refreshing…">
            Refresh
          </Button>

          <Link
            to="/products/new"
            className="inline-flex min-h-10 items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
          >
            Add product
          </Link>
        </div>
      </div>

      {isPending ? (
        <div
          role="status"
          className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
        >
          Loading inventory…
        </div>
      ) : products ? (
        <>
          {isError && (
            <p
              role="alert"
              className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300"
            >
              Refresh failed. Showing previously loaded inventory.
            </p>
          )}

          <StockTable products={products} />
        </>
      ) : (
        <section
          role="alert"
          className="rounded-xl border border-red-200 bg-white p-6 dark:border-red-900 dark:bg-slate-900"
        >
          <h2 className="font-semibold">Could not load inventory</h2>

          <p className="mt-2 text-sm text-red-600 dark:text-red-400">
            {error?.message ?? 'An unexpected error occurred.'}
          </p>

          <Button variant="secondary" className="mt-4" onClick={() => void refetch()} isLoading={isFetching}>
            Try again
          </Button>
        </section>
      )}
    </div>
  );
}
