import { createFileRoute } from '@tanstack/react-router';

import { ConfirmEmailChange } from '../../features/account/components/ConfirmEmailChange';

type ConfirmEmailSearch = {
  token?: string;
};

export const Route = createFileRoute('/_protected/confirm-email')({
  validateSearch: (search: Record<string, unknown>): ConfirmEmailSearch => ({
    token: typeof search.token === 'string' && search.token ? search.token : undefined,
  }),
  component: ConfirmEmailPage,
});

function ConfirmEmailPage() {
  const { token } = Route.useSearch();

  return (
    <section className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <h1 className="mb-4 text-2xl font-bold text-slate-900 dark:text-white">Confirm your new email</h1>

      <ConfirmEmailChange key={token} token={token} />
    </section>
  );
}
