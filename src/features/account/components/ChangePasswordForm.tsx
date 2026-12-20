import { Link } from '@tanstack/react-router';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import { Button } from '../../../components/Button';
import { FormField } from '../../../components/FormField';
import { AccountRequestError, changePassword } from '../api';

type Field = 'currentPassword' | 'newPassword' | 'confirmPassword';
type FieldErrors = Partial<Record<Field, string>>;

const fieldOrder: Field[] = ['currentPassword', 'newPassword', 'confirmPassword'];

// Must match the server's message for a wrong current password (a 401 that isn't an expired session).
const wrongPasswordMessage = 'Current password is incorrect.';

function validate(values: Record<Field, string>): FieldErrors {
  const errors: FieldErrors = {};

  if (!values.currentPassword) {
    errors.currentPassword = 'Enter your current password.';
  }

  if (values.newPassword.length < 8) {
    errors.newPassword = 'Use at least 8 characters.';
  } else if (new TextEncoder().encode(values.newPassword).length > 72) {
    errors.newPassword = 'Password must not exceed 72 bytes.';
  } else if (values.newPassword === values.currentPassword) {
    errors.newPassword = 'Choose a password different from your current one.';
  }

  if (values.confirmPassword !== values.newPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export function ChangePasswordForm() {
  const [values, setValues] = useState<Record<Field, string>>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isChanged, setIsChanged] = useState(false);

  const inputs = useRef<Partial<Record<Field, HTMLInputElement | null>>>({});
  const fieldToFocus = useRef<Field | null>(null);

  // Fields are disabled while a request runs, so focus moves once they're enabled again.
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

  function update(field: Field, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setError(null);
    setIsChanged(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const errors = validate(values);

    setError(null);
    setSessionExpired(false);
    setIsChanged(false);

    if (Object.keys(errors).length > 0) {
      showFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });

      setValues({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setIsChanged(true);
    } catch (requestError) {
      if (!(requestError instanceof AccountRequestError)) {
        setError('Unable to change your password.');
      } else if (requestError.status === 401 && requestError.message === wrongPasswordMessage) {
        showFieldErrors({ currentPassword: wrongPasswordMessage });
      } else if (requestError.status === 401) {
        setSessionExpired(true);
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
          inputs.current.currentPassword = element;
        }}
        id="current-password"
        label="Current password"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        value={values.currentPassword}
        onChange={(event) => update('currentPassword', event.target.value)}
        error={fieldErrors.currentPassword}
        disabled={isSubmitting}
        required
      />

      <FormField
        ref={(element) => {
          inputs.current.newPassword = element;
        }}
        id="new-password"
        label="New password"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        description="Use at least 8 characters."
        value={values.newPassword}
        onChange={(event) => update('newPassword', event.target.value)}
        error={fieldErrors.newPassword}
        disabled={isSubmitting}
        required
      />

      <FormField
        ref={(element) => {
          inputs.current.confirmPassword = element;
        }}
        id="confirm-new-password"
        label="Confirm new password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        value={values.confirmPassword}
        onChange={(event) => update('confirmPassword', event.target.value)}
        error={fieldErrors.confirmPassword}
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

      {sessionExpired && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400"
        >
          Your session has expired.{' '}
          <Link to="/login" className="font-medium underline">
            Log in again
          </Link>{' '}
          to change your password.
        </p>
      )}

      <div role="status">
        {isChanged && (
          <p className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300">
            Your password was changed. You've been signed out on all other devices.
          </p>
        )}
      </div>

      <Button type="submit" isLoading={isSubmitting} loadingText="Changing password…">
        Change password
      </Button>
    </form>
  );
}
