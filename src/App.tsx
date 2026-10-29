import { Link, Outlet } from '@tanstack/react-router';

function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="text-xl font-bold">
            StockPilot
          </Link>

          <nav className="flex items-center gap-6">
            <Link
              to="/"
              className="text-sm font-medium text-slate-600 hover:text-slate-900 [&.active]:font-semibold [&.active]:text-slate-900"
            >
              Dashboard
            </Link>

            <Link
              to="/products"
              className="text-sm font-medium text-slate-600 hover:text-slate-900 [&.active]:font-semibold [&.active]:text-slate-900"
            >
              Products
            </Link>

            <Link
              to="/stock"
              className="text-sm font-medium text-slate-600 hover:text-slate-900 [&.active]:font-semibold [&.active]:text-slate-900"
            >
              Stock
            </Link>

            <Link
              to="/products/new"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Add product
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}

export default App;
