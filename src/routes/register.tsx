import { createFileRoute, redirect } from '@tanstack/react-router';

import { RegisterForm } from '../features/auth/components/RegisterForm';
import { useAuthStore } from '../stores/auth-store';

export const Route = createFileRoute('/register')({
  beforeLoad: () => {
    const { accessToken } = useAuthStore.getState();

    if (accessToken) {
      throw redirect({
        to: '/',
        replace: true,
      });
    }
  },
  component: RegisterPage,
});

function RegisterPage() {
  return (
    <section
      aria-labelledby="register-heading"
      className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8"
    >
      <div className="mb-8">
        <p className="text-sm font-semibold text-blue-600 dark:text-blue-400">Stockly</p>

        <h1 id="register-heading" className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
          Create your account
        </h1>

        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Get started with product and inventory management.
        </p>
      </div>

      <RegisterForm />
    </section>
  );
}
