import { createRouter } from '@tanstack/react-router';

import { ErrorPage } from './components/ErrorPage';
import { routeTree } from './routeTree.gen';

export const router = createRouter({
  routeTree,
  defaultErrorComponent: ErrorPage,
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
