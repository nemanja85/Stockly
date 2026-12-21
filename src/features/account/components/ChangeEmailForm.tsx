import { useEffect, useRef, useState, type FormEvent } from 'react';

import { Button } from '../../../components/Button';
import { FormField } from '../../../components/FormField';
import { AccountRequestError, requestEmailChange, WRONG_PASSWORD_MESSAGE } from '../api';
import { SessionExpiredAlert } from './SessionExpiredAlert';

type Field = 'newEmail' | 'currentPassword';
type FieldErrors = Partial<Record<Field, string>>;

const fieldOrder: Field[] = ['newEmail', 'currentPassword'];

type ChangeEmailFormProps = {
  currentEmail: string;
};

function validate(newEmail: string, currentPassword: string, currentEmail: string): FieldErrors {
  const errors: FieldErrors = {};

  if (!/^\S+@\S+\.\S+$/.test(newEmail)) {
    errors.newEmail = 'Enter a valid email address.';
  } else if (newEmail === currentEmail.toLowerCase()) {
    errors.newEmail = 'This is already your email.';
  }

  if (!currentPassword) {
    errors.currentPassword = 'Enter your current password.';
  }

  return errors;
}

export function ChangeEmailForm({ currentEmail }: ChangeEmailFormProps) {
  const [newEmail, setNewEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const inputs = useRef<Partial<Record<Field, HTMLInputElement | null>>>({});
  const fieldToFocus = useRef<Field | null>(null);

  useEffect(() => {
    if (!isSubmitting && fieldToFocus.current) {
      inputs.current[fieldToFocus.current]?.focus();
      fieldToFocus.current = null;
    }
  }, [fieldErrors, isSubmitting]);

  function showFieldErrors(errors: FieldErrors) {
    fieldToFocus.current = fieldOrder.find((field) => errors[field]) ?? null;
    setFieldErrors(errors);
  }

  function clearMessages(field: Field) {
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setError(null);
    setSentTo(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const email = newEmail.trim().toLowerCase();
    const errors = validate(email, currentPassword, currentEmail);

    setError(null);
    setSessionExpired(false);
    setSentTo(null);

    if (Object.keys(errors).length > 0) {
      showFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const { pendingEmail } = await requestEmailChange({ newEmail: email, currentPassword });

      setNewEmail('');
      setCurrentPassword('');
      setSentTo(pendingEmail);
    } catch (requestError) {
      if (!(requestError instanceof AccountRequestError)) {
        setError('Unable to change your email.');
      } else if (requestError.status === 401 && requestError.message === WRONG_PASSWORD_MESSAGE) {
        showFieldErrors({ currentPassword: requestError.message });
      } else if (requestError.status === 401) {
        setSessionExpired(true);
      } else if (requestError.status === 409) {
        showFieldErrors({ newEmail: requestError.message });
      } else if (Object.keys(requestError.fieldErrors).length > 0) {
        showFieldErrors(requestError.fieldErrors);
      } else {
        setError(requestError.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <FormField
        ref={(element) => {
          inputs.current.newEmail = element;
        }}
        id="new-email"
        label="New email"
        name="newEmail"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={newEmail}
        onChange={(event) => {
          setNewEmail(event.target.value);
          clearMessages('newEmail');
        }}
        error={fieldErrors.newEmail}
        disabled={isSubmitting}
        required
      />

      <FormField
        ref={(element) => {
          inputs.current.currentPassword = element;
        }}
        id="email-current-password"
        label="Current password"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        value={currentPassword}
        onChange={(event) => {
          setCurrentPassword(event.target.value);
          clearMessages('currentPassword');
        }}
        error={fieldErrors.currentPassword}
        disabled={isSubmitting}
        required
      />

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400"
        >
          {error}
        </p>
      )}

      {sessionExpired && <SessionExpiredAlert returnTo="/settings" />}

      <div role="status">
        {sentTo && (
          <p className="wrap-break-word rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300">
            We sent a confirmation link to {sentTo}. Open it within 1 hour to finish. Until then, your email stays{' '}
            {currentEmail}.
          </p>
        )}
      </div>

      <Button type="submit" isLoading={isSubmitting} loadingText="Sending link…">
        Send confirmation link
      </Button>
    </form>
  );
}
