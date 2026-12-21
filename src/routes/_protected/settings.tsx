import { createFileRoute } from '@tanstack/react-router';

import { ChangeEmailForm } from '../../features/account/components/ChangeEmailForm';
import { ChangePasswordForm } from '../../features/account/components/ChangePasswordForm';
import { useAuthStore } from '../../stores/auth-store';

export const Route = createFileRoute('/_protected/settings')({
  component: SettingsPage,
});

const sectionClass =
  'rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900';

function SettingsPage() {
  const user = useAuthStore((state) => state.user);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Settings</h1>
        <p className="text-slate-500 dark:text-slate-400">Manage your account and security.</p>
      </div>

      <section aria-labelledby="account-heading" className={sectionClass}>
        <h2 id="account-heading" className="text-lg font-semibold text-slate-900 dark:text-white">
          Account
        </h2>

        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-slate-500 dark:text-slate-400">Name</dt>
            <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">{user?.name}</dd>
          </div>

          <div>
            <dt className="text-sm text-slate-500 dark:text-slate-400">Email</dt>
            <dd className="mt-1 break-all font-medium text-slate-900 dark:text-slate-100">{user?.email}</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="email-heading" className={sectionClass}>
        <h2 id="email-heading" className="text-lg font-semibold text-slate-900 dark:text-white">
          Change email
        </h2>
        <p className="mb-6 mt-1 text-sm text-slate-500 dark:text-slate-400">
          We'll send a confirmation link to the new address and let your current address know.
        </p>

        <ChangeEmailForm currentEmail={user?.email ?? ''} />
      </section>

      <section aria-labelledby="password-heading" className={sectionClass}>
        <h2 id="password-heading" className="text-lg font-semibold text-slate-900 dark:text-white">
          Change password
        </h2>
        <p className="mb-6 mt-1 text-sm text-slate-500 dark:text-slate-400">
          Changing your password signs you out on all other devices.
        </p>

        <ChangePasswordForm />
      </section>
    </div>
  );
}
