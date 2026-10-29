import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { fetchProducts } from '../features/products/api';

export const Route = createFileRoute('/')({
  component: DashboardPage,
});

function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['products'],
    queryFn: fetchProducts,
  });

  const products = data ?? [];

  const totalProducts = products.length;
  const totalUnits = products.reduce((sum, product) => sum + product.quantity, 0);
  const inventoryValue = products.reduce((sum, product) => sum + product.quantity * product.price, 0);
  const lowStockProducts = products.filter((product) => product.quantity <= product.lowStockThreshold);

  if (isLoading) {
    return <p className="text-slate-500">Loading dashboard…</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-slate-500">Overview of your products and inventory.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total products" value={totalProducts.toString()} />
        <StatCard label="Total units in stock" value={totalUnits.toString()} />
        <StatCard label="Inventory value" value={`$${inventoryValue.toLocaleString()}`} />
        <StatCard label="Low stock products" value={lowStockProducts.length.toString()} />
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Low stock alerts</h2>
          <Link to="/stock" className="text-sm font-medium text-blue-600 hover:text-blue-700">
            View stock
          </Link>
        </div>

        {lowStockProducts.length === 0 ? (
          <p className="text-slate-500">No products are low on stock.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {lowStockProducts.map((product) => (
              <li key={product.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium">{product.name}</p>
                  <p className="text-sm text-slate-500">SKU: {product.sku}</p>
                </div>

                <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-700">
                  {product.quantity} left
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </div>
  );
}
