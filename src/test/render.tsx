import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
  type RouteComponent,
} from '@tanstack/react-router';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';

type RenderOptions = {
  /** Route path the screen is mounted at. */
  path?: string;
  /** URL the test starts on, including any search string. Defaults to `path`. */
  initialEntry?: string;
  /** Search parsing for the screen's route, e.g. a route's own `validateSearch`. */
  validateSearch?: (search: Record<string, unknown>) => object;
};

/** Pages the screens link to, so tests can check where a link leads. */
const linkTargets: Record<string, string> = {
  '/': 'Dashboard page',
  '/login': 'Login page',
  '/settings': 'Settings page',
};

export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false },
    },
  });
}

/**
 * Renders a screen inside a fresh QueryClientProvider and an in-memory router,
 * so components that use queries, links or search params work as in the app.
 */
export async function renderWithProviders(
  screen: ReactNode | RouteComponent,
  { path = '/screen', initialEntry = path, validateSearch }: RenderOptions = {},
) {
  const queryClient = createTestQueryClient();
  const Screen: RouteComponent = typeof screen === 'function' ? screen : () => <>{screen}</>;

  const rootRoute = createRootRoute({ component: Outlet });
  const routes = [
    createRoute({ getParentRoute: () => rootRoute, path, component: Screen, validateSearch }),
    ...Object.entries(linkTargets)
      .filter(([targetPath]) => targetPath !== path)
      .map(([targetPath, text]) =>
        createRoute({ getParentRoute: () => rootRoute, path: targetPath, component: () => <p>{text}</p> }),
      ),
  ];

  const router = createRouter({
    routeTree: rootRoute.addChildren(routes),
    history: createMemoryHistory({ initialEntries: [initialEntry] }),
  });

  await router.load();

  const user = userEvent.setup();
  const result = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  return { ...result, user, router, queryClient };
}
