import type { QueryClient } from '@tanstack/react-query';

import type { router as appRouter } from '../router';
import { useAuthStore } from '../stores/auth-store';
import { onApiError } from './api-client';

export const SESSION_EXPIRED_REASON = 'session-expired';

export function installGlobalErrorHandling(queryClient: QueryClient, router: typeof appRouter): () => void {
  return onApiError((error, { options }) => {
    if (error.status !== 401 || options.skipSessionCheck) {
      return;
    }

    const { user, endSession } = useAuthStore.getState();

    // Several requests can fail together; the first one handles it.
    if (!user) {
      return;
    }

    endSession();
    queryClient.clear();

    const { pathname, href } = router.state.location;

    if (pathname === '/login') {
      return;
    }

    void router.navigate({
      to: '/login',
      search: { redirect: href, reason: SESSION_EXPIRED_REASON },
      replace: true,
    });
  });
}
