type SkeletonProps = {
  className?: string;
};

export function Skeleton({ className = '' }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-md bg-slate-200 motion-safe:animate-pulse dark:bg-slate-800 ${className}`}
    />
  );
}

type SkeletonTextProps = {
  lines?: number;
  className?: string;
};

export function SkeletonText({ lines = 3, className = '' }: SkeletonTextProps) {
  return (
    <div aria-hidden="true" className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} className={`h-4 ${lines > 1 && index === lines - 1 ? 'w-2/3' : 'w-full'}`} />
      ))}
    </div>
  );
}

type SkeletonTableProps = {
  rows?: number;
  columns?: number;
  label?: string;
};

export function SkeletonTable({ rows = 5, columns = 4, label = 'Loading…' }: SkeletonTableProps) {
  const gridStyle = { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` };

  return (
    <div
      role="status"
      className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
    >
      <span className="sr-only">{label}</span>

      <div aria-hidden="true" className="divide-y divide-slate-100 dark:divide-slate-800">
        <div className="grid gap-4 px-6 py-4" style={gridStyle}>
          {Array.from({ length: columns }, (_, column) => (
            <Skeleton key={column} className="h-3 w-20" />
          ))}
        </div>

        {Array.from({ length: rows }, (_, row) => (
          <div key={row} className="grid gap-4 px-6 py-5" style={gridStyle}>
            {Array.from({ length: columns }, (_, column) => (
              <Skeleton key={column} className={`h-4 ${column === 0 ? 'w-3/4' : 'w-1/2'}`} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
