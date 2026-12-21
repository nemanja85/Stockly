import { Link } from '@tanstack/react-router';

type SessionExpiredAlertProps = {
  /** Path to return to after logging in. */
  returnTo: string;
};

export function SessionExpiredAlert({ returnTo }: SessionExpiredAlertProps) {
  return (
    <p
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400"
    >
      Your session has expired.{' '}
      <Link to="/login" search={{ redirect: returnTo }} className="font-medium underline">
        Log in again
      </Link>{' '}
      to continue.
    </p>
  );
}
