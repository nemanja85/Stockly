type SpinnerProps = {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  decorative?: boolean;
  className?: string;
};

const sizeClasses = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-10 w-10',
} as const;

export function Spinner({ size = 'md', label = 'Loading…', decorative = false, className = '' }: SpinnerProps) {
  const icon = (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`${sizeClasses[size]} shrink-0 motion-safe:animate-spin motion-reduce:animate-pulse`}
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );

  if (decorative) {
    return icon;
  }

  return (
    <span role="status" className={`inline-flex items-center text-blue-600 dark:text-blue-400 ${className}`}>
      {icon}
      <span className="sr-only">{label}</span>
    </span>
  );
}
