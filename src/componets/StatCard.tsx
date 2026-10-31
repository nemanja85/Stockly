import { type StatCard } from '../features/products/types';

export function StatCard({ label, value }: StatCard) {
  return (
    <div className="rounded-xl border border-slate-200 text-slate-500 bg-white p-6">
      <p className="text-sm">{label}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </div>
  );
}
