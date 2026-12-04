import { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import type { Product, StockStatus } from '../types';
import { getStockStatus, statusLabels } from './stock-status';

type StockChartsProps = {
  products: Product[];
};

const statusOrder: StockStatus[] = ['in-stock', 'low-stock', 'out-of-stock'];

const statusColors: Record<StockStatus, string> = {
  'in-stock': '#14b8a6',
  'low-stock': '#f59e0b',
  'out-of-stock': '#ef4444',
};

const MAX_BARS = 8;

const tooltipStyle = {
  backgroundColor: '#0f172a',
  border: '1px solid #334155',
  borderRadius: 8,
  color: '#f1f5f9',
  fontSize: 12,
};

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') {
      return;
    }

    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);

    query.addEventListener('change', onChange);

    return () => query.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export function StockCharts({ products }: StockChartsProps) {
  const reducedMotion = usePrefersReducedMotion();

  const statusData = useMemo(
    () =>
      statusOrder.map((status) => ({
        status,
        name: statusLabels[status],
        value: products.filter((product) => getStockStatus(product) === status).length,
        fill: statusColors[status],
      })),
    [products],
  );

  const levelData = useMemo(
    () =>
      [...products]
        .sort((a, b) => a.quantity - b.quantity)
        .slice(0, MAX_BARS)
        .map((product) => ({
          name: product.name,
          quantity: product.quantity,
          lowStockThreshold: product.lowStockThreshold,
          fill: statusColors[getStockStatus(product)],
        })),
    [products],
  );

  if (products.length === 0) {
    return null;
  }

  const panelClass = 'rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900';

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <figure className={`${panelClass} lg:col-span-2`} aria-labelledby="status-chart-title">
        <figcaption id="status-chart-title" className="text-base font-semibold">
          Stock status
        </figcaption>

        <div className="relative mt-4 h-56 text-slate-600 dark:text-slate-400">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={statusData.filter((item) => item.value > 0)}
                dataKey="value"
                nameKey="name"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={2}
                stroke="none"
                isAnimationActive={!reducedMotion}
              />
              <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#f1f5f9' }} />
            </PieChart>
          </ResponsiveContainer>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
          >
            <span className="text-2xl font-semibold text-slate-900 dark:text-slate-50">{products.length}</span>
            <span className="text-xs">products</span>
          </div>
        </div>

        <ul className="mt-4 space-y-2 text-sm">
          {statusData.map((item) => (
            <li key={item.status} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.fill }} />
                {item.name}
              </span>

              <span className="font-medium">{item.value}</span>
            </li>
          ))}
        </ul>
      </figure>

      <figure className={`${panelClass} lg:col-span-3`} aria-labelledby="levels-chart-title">
        <figcaption id="levels-chart-title" className="text-base font-semibold">
          Lowest stock levels
        </figcaption>

        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          The {Math.min(MAX_BARS, products.length)} products with the fewest units, compared with their low-stock
          threshold.
        </p>

        <div className="mt-4 h-72 text-slate-600 dark:text-slate-400">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={levelData} layout="vertical" margin={{ left: 8, right: 16 }}>
              <CartesianGrid horizontal={false} stroke="currentColor" strokeOpacity={0.15} />

              <XAxis
                type="number"
                allowDecimals={false}
                tick={{ fill: 'currentColor', fontSize: 12 }}
                stroke="currentColor"
                strokeOpacity={0.3}
              />

              <YAxis
                type="category"
                dataKey="name"
                width={120}
                tick={{ fill: 'currentColor', fontSize: 12 }}
                stroke="currentColor"
                strokeOpacity={0.3}
              />

              <Tooltip
                cursor={{ fill: 'currentColor', fillOpacity: 0.08 }}
                contentStyle={tooltipStyle}
                itemStyle={{ color: '#f1f5f9' }}
              />

              <Bar dataKey="quantity" name="Units in stock" radius={[0, 4, 4, 0]} isAnimationActive={!reducedMotion} />

              <Bar
                dataKey="lowStockThreshold"
                name="Low-stock threshold"
                fill="#94a3b8"
                fillOpacity={0.5}
                radius={[0, 4, 4, 0]}
                isAnimationActive={!reducedMotion}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <p className="sr-only">The full list of quantities and thresholds is available in the inventory table below.</p>
      </figure>
    </div>
  );
}
