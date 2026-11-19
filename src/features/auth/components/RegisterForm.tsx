import { Link } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';

import { Button } from '../../../components/Button';
import { FormField } from '../../../components/FormField';
import { register as registerRequest } from '../api';

interface FieldErrors {
  name?: string;
  password?: string;
  confirmPassword?: string;
}

export function RegisterForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);

  function clearErrors() {
    setFieldErrors({});
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const errors: FieldErrors = {};

    if (!name.trim()) {
      errors.name = 'Enter your name.';
    }

    if (password.length < 8) {
      errors.password = 'Use at least 8 characters.';
    } else if (new TextEncoder().encode(password).length > 72) {
      errors.password = 'Password must not exceed 72 bytes.';
    }

    if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(errors);
    setError(null);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      await registerRequest({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });

      setPassword('');
      setConfirmPassword('');
      setIsRegistered(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to create your account.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isRegistered) {
    return (
      <div className="space-y-5">
        <p
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300"
        >
          Your account has been created. You can now log in.
        </p>

        <Link
          to="/login"
          className="inline-flex rounded-lg text-sm font-medium text-blue-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-blue-400"
        >
          Go to login
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <FormField
        id="register-name"
        label="Name"
        name="name"
        autoComplete="name"
        placeholder="Your name"
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          clearErrors();
        }}
        error={fieldErrors.name}
        disabled={isSubmitting}
        required
      />

      <FormField
        id="register-email"
        label="Email"
        name="email"
        type="email"
        autoComplete="username"
        placeholder="you@example.com"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          clearErrors();
        }}
        disabled={isSubmitting}
        required
      />

      <FormField
        id="register-password"
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        placeholder="Create a password"
        description="Use at least 8 characters."
        minLength={8}
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          clearErrors();
        }}
        error={fieldErrors.password}
        disabled={isSubmitting}
        required
      />

      <FormField
        id="register-confirm-password"
        label="Confirm password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        placeholder="Repeat your password"
        value={confirmPassword}
        onChange={(event) => {
          setConfirmPassword(event.target.value);
          clearErrors();
        }}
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

      <Button
        type="submit"
        variant="primary"
        size="lg"
        isLoading={isSubmitting}
        loadingText="Creating account..."
        className="w-full"
      >
        Create account
      </Button>

      <p className="text-center text-sm text-slate-600 dark:text-slate-400">
        Already have an account?{' '}
        <Link
          to="/login"
          className="rounded font-medium text-blue-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-blue-400"
        >
          Log in
        </Link>
      </p>
    </form>
  );
}
