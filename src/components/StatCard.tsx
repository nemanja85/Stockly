import { type StatCard } from '../features/types';

export function StatCard({ label, value }: StatCard) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none dark:hover:border-slate-700">
      <div
        aria-hidden="true"
        className="absolute inset-x-6 top-0 h-px bg-linear-to-r from-transparent via-blue-400/40 to-transparent"
      />

      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>

      <p className="mt-4 wrap-break-words text-3xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-50">
        {value}
      </p>
    </div>
  );
}
