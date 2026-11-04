import { Link } from '@tanstack/react-router';

const navigationItems = [
  {
    to: '/',
    label: 'Dashboard',
    exact: true,
  },
  {
    to: '/products',
    label: 'Products',
    exact: false,
  },
  {
    to: '/products/new',
    label: ' Add product',
    exact: false,
  },
  {
    to: '/stock',
    label: 'Stock',
    exact: false,
  },
] as const;

type AppNavigationProps = {
  id?: string;
  className?: string;
  onNavigate?: () => void;
};

export function AppNavigation({ id, className = '', onNavigate }: AppNavigationProps) {
  return (
    <nav id={id} aria-label="Main navigation" className={className}>
      {navigationItems.map(({ to, label, exact }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{ exact }}
          onClick={() => onNavigate?.()}
          className={[
            'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
            'focus-visible:outline-none focus-visible:ring-2',
            'focus-visible:ring-blue-500',
          ].join(' ')}
          activeProps={{
            className: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
            'aria-current': 'page',
          }}
          inactiveProps={{
            className:
              'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white',
          }}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
