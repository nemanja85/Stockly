import { Link } from '@tanstack/react-router';
import { useState } from 'react';

import { Button } from '../../../components/Button';
import { useAuthStore } from '../../../stores/auth-store';
import { AccountRequestError, confirmEmailChange } from '../api';
import { SessionExpiredAlert } from './SessionExpiredAlert';

const linkClass =
  'inline-flex rounded text-sm font-medium text-blue-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-blue-400';

const errorClass =
  'rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400';

type ConfirmEmailChangeProps = {
  token?: string;
};

type Failure = {
  message: string;
  isFinal: boolean;
};

export function ConfirmEmailChange({ token }: ConfirmEmailChangeProps) {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedEmail, setConfirmedEmail] = useState<string | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  async function handleConfirm() {
    if (!token || isSubmitting) {
      return;
    }

    setFailure(null);
    setSessionExpired(false);
    setIsSubmitting(true);

    try {
      const { id, name, email, role } = await confirmEmailChange(token);

      setUser({ id, name, email, role });
      setConfirmedEmail(email);
    } catch (error) {
      if (!(error instanceof AccountRequestError)) {
        setFailure({ message: 'Unable to confirm your email.', isFinal: false });
      } else if (error.status === 401) {
        setSessionExpired(true);
      } else {
        setFailure({
          message: error.message,
          isFinal: error.status === 400 || error.status === 409,
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (confirmedEmail) {
    return (
      <div className="space-y-5">
        <p
          role="status"
          className="break-words rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300"
        >
          Your email is now {confirmedEmail}. Use it the next time you log in.
        </p>

        <Link to="/settings" className={linkClass}>
          Back to settings
        </Link>
      </div>
    );
  }

  if (!token || failure?.isFinal) {
    return (
      <div className="space-y-5">
        <p role="alert" className={errorClass}>
          {failure?.message ?? 'This confirmation link is incomplete.'}
        </p>

        <p className="break-words text-sm text-slate-600 dark:text-slate-400">
          You're logged in as {user?.email}. If the link was for another account, log in to that account and open it
          again. Otherwise, request a new link in settings.
        </p>

        <Link to="/settings" className={linkClass}>
          Go to settings
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <p className="break-words text-sm text-slate-600 dark:text-slate-400">
        Your account email is currently {user?.email}. Confirm to replace it with the address this link was sent to.
      </p>

      {failure && (
        <p role="alert" className={errorClass}>
          {failure.message}
        </p>
      )}

      {sessionExpired && <SessionExpiredAlert returnTo={`/confirm-email?token=${encodeURIComponent(token)}`} />}

      <Button onClick={handleConfirm} isLoading={isSubmitting} loadingText="Confirming…">
        Confirm new email
      </Button>
    </div>
  );
}
