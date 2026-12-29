import { MutationCache, QueryClient } from '@tanstack/react-query';

import { notify } from '../stores/notifications';
import { getErrorMessage, isApiError } from './api-client';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      showsOwnError?: boolean;
    };
  }
}

const MAX_RETRIES = 2;

function shouldRetry(failureCount: number, error: unknown): boolean {
  if (!isApiError(error) || failureCount >= MAX_RETRIES) {
    return false;
  }

  return error.isNetworkError || error.status >= 500;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        if (mutation.meta?.showsOwnError || (isApiError(error) && error.status === 401)) {
          return;
        }

        notify(getErrorMessage(error));
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 5,
        refetchOnWindowFocus: false,
        retry: shouldRetry,
      },
      mutations: {
        retry: false,
      },
    },
  });
}
