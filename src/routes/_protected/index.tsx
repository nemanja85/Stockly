import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';

import { Button } from '../../components/Button';
import { Skeleton } from '../../components/Skeleton';
import { StatCard } from '../../components/StatCard';
import { fetchProducts } from '../../features/products/api';
import { getErrorMessage } from '../../lib/api-client';
import { StockCharts } from '../../features/stock/StockCharts';

export const Route = createFileRoute('/_protected/')({
  component: DashboardPage,
});

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

function DashboardPage() {
  const { data, error, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['products'],
    queryFn: fetchProducts,
  });

  const products = data ?? [];

  const totalProducts = products.length;
  const totalUnits = products.reduce((sum, product) => sum + product.quantity, 0);
  const inventoryValue = products.reduce((sum, product) => sum + product.quantity * product.price, 0);
  const lowStockProducts = products.filter((product) => product.quantity <= product.lowStockThreshold);

  if (isLoading) {
    return (
      <div role="status" className="space-y-8">
        <span className="sr-only">Loading dashboard…</span>

        <div aria-hidden="true" className="space-y-8">
          <div className="space-y-3">
            <Skeleton className="h-8 w-44 rounded-lg" />
            <Skeleton className="h-4 w-64 max-w-full" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-36 rounded-2xl" />
            ))}
          </div>

          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300"
      >
        <p className="font-semibold">Unable to load the dashboard.</p>
        <p className="mt-1">{getErrorMessage(error)}</p>
        <Button variant="secondary" className="mt-4" onClick={() => void refetch()} isLoading={isFetching}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">
          Inventory overview
        </p>

        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">Dashboard</h1>

        <p className="text-sm text-slate-500 dark:text-slate-400">
          Keep track of your products, stock levels, and inventory value.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total products" value={totalProducts.toLocaleString()} />
        <StatCard label="Total units in stock" value={totalUnits.toLocaleString()} />
        <StatCard label="Inventory value" value={currencyFormatter.format(inventoryValue)} />
        <StatCard label="Low stock products" value={lowStockProducts.length.toLocaleString()} />
      </div>

      <StockCharts products={products} />

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-6 py-5 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Low stock alerts</h2>

              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-sm font-semibold text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">
                {lowStockProducts.length}
              </span>
            </div>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Products at or below their stock threshold.
            </p>
          </div>

          <Link
            to="/stock"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            View stock
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        {lowStockProducts.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-medium text-slate-900 dark:text-slate-100">Your stock levels look good</p>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              No products are currently below their stock threshold.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {lowStockProducts.map((product) => {
              const isOutOfStock = product.quantity === 0;

              return (
                <li
                  key={product.id}
                  className="flex items-center justify-between gap-4 px-6 py-5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <span
                      aria-hidden="true"
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${isOutOfStock ? 'bg-rose-500' : 'bg-amber-400'}`}
                    />

                    <div className="min-w-0">
                      <p className="truncate text-md font-semibold text-slate-900 dark:text-slate-100">
                        {product.name}
                      </p>

                      <p className="mt-1 break-all text-xs text-slate-500 dark:text-slate-400">SKU: {product.sku}</p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${
                      isOutOfStock
                        ? 'bg-rose-50 text-rose-700 ring-rose-600/10 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20'
                        : 'bg-amber-50 text-amber-700 ring-amber-600/10 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/20'
                    }`}
                  >
                    {isOutOfStock ? 'Out of stock' : `${product.quantity} left`}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
