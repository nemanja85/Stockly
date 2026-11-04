import { createRootRoute } from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools';
import { AppLayout } from '../components/layout/AppLayout';
import { NotFoundPage } from '../components/NotFoundPage';

export const Route = createRootRoute({
  component: RootComponent,

  notFoundComponent: () => <NotFoundPage title="404" description="We couldn’t find this page in Stockly." />,
});

function RootComponent() {
  return (
    <>
      <AppLayout />

      {import.meta.env.DEV && <TanStackRouterDevtools />}
    </>
  );
}
