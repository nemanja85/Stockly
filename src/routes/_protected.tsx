import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';

import { useAuthStore } from '../stores/auth-store';

export const Route = createFileRoute('/_protected')({
  beforeLoad: async ({ location }) => {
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
