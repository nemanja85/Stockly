import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { fetchProduct } from '../../../features/products/api';
import { Spinner } from '../../../components/Spinner';

export const Route = createFileRoute('/_protected/products/$productId')({
  component: ProductDetailsPage,
});

function ProductDetailsPage() {
  const { productId } = Route.useParams();

  const {
    data: product,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['product', productId],
    queryFn: () => fetchProduct(productId),
    retry: false,
  });

  if (isPending) {
    return (
      <div className="flex justify-center py-16">
        <Spinner size="lg" label="Loading product…" />
      </div>
    );
  }

  if (isError) {
    return (
      <section className="rounded-xl border border-red-200 bg-white p-6 dark:border-red-900 dark:bg-slate-900">
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Could not load product</h1>

        <p role="alert" className="mt-2 text-red-600 dark:text-red-400">
          {error.message}
        </p>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {isFetching ? 'Loading…' : 'Try again'}
          </button>

          <Link to="/products" className="rounded-lg border border-slate-300 px-4 py-2 text-sm dark:border-slate-700">
            Back to products
          </Link>
        </div>
      </section>
    );
  }

  const status =
    product.quantity === 0 ? 'Out of stock' : product.quantity <= product.lowStockThreshold ? 'Low stock' : 'In stock';

  const statusClass =
    product.quantity === 0
      ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300'
      : product.quantity <= product.lowStockThreshold
        ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300';

  return (
    <div className="space-y-6">
      <Link to="/products" className="inline-flex text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
        ← Back to products
      </Link>

      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{product.name}</h1>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">SKU: {product.sku}</p>
          </div>

          <span className={`rounded-full px-3 py-1 text-sm font-medium ${statusClass}`}>{status}</span>
        </div>

        <dl className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-sm text-slate-500 dark:text-slate-400">Category</dt>
            <dd className="mt-1 font-semibold">{product.category || 'Uncategorized'}</dd>
          </div>

          <div>
            <dt className="text-sm text-slate-500 dark:text-slate-400">Price</dt>
            <dd className="mt-1 font-semibold">${product.price.toFixed(2)}</dd>
          </div>

          <div>
            <dt className="text-sm text-slate-500 dark:text-slate-400">Quantity</dt>
            <dd className="mt-1 font-semibold">{product.quantity}</dd>
          </div>

          <div>
            <dt className="text-sm text-slate-500 dark:text-slate-400">Low stock threshold</dt>
            <dd className="mt-1 font-semibold">{product.lowStockThreshold}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
