import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';

import { useAuthStore } from '../stores/auth-store';

export const Route = createFileRoute('/_protected')({
  beforeLoad: async ({ location }) => {
    // Restore the cookie session after a full page load. If the check fails, fall through to login.
    await useAuthStore
      .getState()
      .checkSession()
      .catch(() => undefined);

    const user = useAuthStore.getState().user;
    if (!user) {
      throw redirect({
        to: '/login',
        search: {
          redirect: location.href,
        },
      });
    }
  },
  component: () => <Outlet />,
});
