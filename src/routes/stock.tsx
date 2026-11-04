import { createFileRoute, Link } from '@tanstack/react-router';

export const Route = createFileRoute('/stock')({
  component: StockPage,
});

function StockPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Stock</h1>

        <p className="mt-1 text-slate-500 dark:text-slate-400">Monitor your inventory and stock levels.</p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-semibold">Inventory overview</h2>

        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          View your products to check available quantities and low-stock items.
        </p>

        <Link
          to="/products"
          className="mt-4 inline-flex rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500"
        >
          View products
        </Link>
      </section>
    </div>
  );
}
