import { Link, useRouter } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';

import { Button } from '../../../components/Button';
import { FormField } from '../../../components/FormField';
import { useAuthStore } from '../../../stores/auth-store';
import { getSafeRedirect } from '../redirect';

type LoginFormProps = {
  /** Path to open after login. Paths outside the app are ignored. */
  redirectTo?: string;
};

export function LoginForm({ redirectTo }: LoginFormProps) {
  const router = useRouter();

  const login = useAuthStore((state) => state.login);
  const clearError = useAuthStore((state) => state.clearError);
  const isLoggingIn = useAuthStore((state) => state.isLoggingIn);
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);
  const error = useAuthStore((state) => state.error);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const isBusy = isLoggingIn || isLoggingOut;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isBusy) {
      return;
    }

    try {
      await login({
        email: email.trim(),
        password,
      });
    } catch {
      return;
    }

    router.history.replace(getSafeRedirect(redirectTo));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <FormField
        id="login-email"
        label="Email"
        name="email"
        type="email"
        autoComplete="username"
        placeholder="you@example.com"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          clearError();
        }}
        disabled={isBusy}
        required
      />

      <FormField
        id="login-password"
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        placeholder="Enter your password"
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          clearError();
        }}
        disabled={isBusy}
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

      <p role="status" className="sr-only">
        {isLoggingIn ? 'Logging in…' : ''}
      </p>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        isLoading={isLoggingIn}
        loadingText="Logging in..."
        disabled={isLoggingOut}
        className="w-full"
      >
        Log in
      </Button>
      <p className="text-center text-sm text-slate-600 dark:text-slate-400">
        Don&apos;t have an account?{' '}
        <Link
          to="/register"
          className="rounded font-medium text-blue-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-blue-400"
        >
          Create account
        </Link>
      </p>
    </form>
  );
}
