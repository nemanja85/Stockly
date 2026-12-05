import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router';
import { describe, expect, it, vi } from 'vitest';

import { NotFoundPage } from './NotFoundPage';

type NotFoundProps = Parameters<typeof NotFoundPage>[0];

type RenderOptions = {
  entries?: string[];
  initialIndex?: number;
  props?: NotFoundProps;
};

async function renderNotFound({ entries = ['/does-not-exist'], initialIndex, props = {} }: RenderOptions = {}) {
  const rootRoute = createRootRoute({
    component: Outlet,
    notFoundComponent: () => <NotFoundPage {...props} />,
  });

  const routes = ['/', '/products'].map((path) =>
    createRoute({
      getParentRoute: () => rootRoute,
      path,
      component: () => <p>{`Page ${path}`}</p>,
    }),
  );

  const router = createRouter({
    routeTree: rootRoute.addChildren(routes),
    history: createMemoryHistory({ initialEntries: entries, initialIndex }),
  });

  render(<RouterProvider router={router} />);

  await screen.findByRole('heading', { level: 1 });

  return router;
}

describe('NotFoundPage', () => {
  describe('content', () => {
    it('renders for an unknown URL', async () => {
      await renderNotFound();

      expect(screen.getByRole('heading', { level: 1, name: '404' })).toBeInTheDocument();
      expect(screen.getByText('The page you are looking for does not exist or has been moved.')).toBeInTheDocument();
    });

    it('is a labelled region', async () => {
      await renderNotFound();

      expect(screen.getByRole('region', { name: '404' })).toBeInTheDocument();
    });

    it('accepts a custom title and description', async () => {
      await renderNotFound({
        props: { title: 'Product not found', description: 'This product was removed.' },
      });

      expect(screen.getByRole('heading', { level: 1, name: 'Product not found' })).toBeInTheDocument();
      expect(screen.getByText('This product was removed.')).toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'Product not found' })).toBeInTheDocument();
    });

    it('keeps the unknown URL in the address', async () => {
      const router = await renderNotFound({ entries: ['/does-not-exist'] });

      expect(router.state.location.pathname).toBe('/does-not-exist');
    });
  });

  describe('links', () => {
    it('links to the dashboard and products', async () => {
      await renderNotFound();

      expect(screen.getByRole('link', { name: 'Back to dashboard' })).toHaveAttribute('href', '/');
      expect(screen.getByRole('link', { name: 'View products' })).toHaveAttribute('href', '/products');
    });

    it('navigates to the dashboard', async () => {
      const user = userEvent.setup();
      const router = await renderNotFound();

      await user.click(screen.getByRole('link', { name: 'Back to dashboard' }));

      expect(await screen.findByText('Page /')).toBeInTheDocument();
      expect(router.state.location.pathname).toBe('/');
    });

    it('navigates to products', async () => {
      const user = userEvent.setup();
      const router = await renderNotFound();

      await user.click(screen.getByRole('link', { name: 'View products' }));

      expect(await screen.findByText('Page /products')).toBeInTheDocument();
      expect(router.state.location.pathname).toBe('/products');
    });
  });

  describe('go back', () => {
    it('renders the Go back button', async () => {
      await renderNotFound();

      expect(screen.getByRole('button', { name: 'Go back' })).toBeInTheDocument();
    });

    it('returns to the previous page when history exists', async () => {
      const user = userEvent.setup();
      const router = await renderNotFound({
        entries: ['/', '/products', '/does-not-exist'],
        initialIndex: 2,
      });

      expect(router.history.canGoBack()).toBe(true);

      await user.click(screen.getByRole('button', { name: 'Go back' }));

      await waitFor(() => expect(router.state.location.pathname).toBe('/products'));
      expect(await screen.findByText('Page /products')).toBeInTheDocument();
    });

    it('uses history.back when history exists', async () => {
      const user = userEvent.setup();
      const router = await renderNotFound({
        entries: ['/', '/does-not-exist'],
        initialIndex: 1,
      });
      const back = vi.spyOn(router.history, 'back');

      await user.click(screen.getByRole('button', { name: 'Go back' }));

      expect(back).toHaveBeenCalledTimes(1);
    });

    it('falls back to the dashboard when there is no history', async () => {
      const user = userEvent.setup();
      const router = await renderNotFound({ entries: ['/does-not-exist'] });

      expect(router.history.canGoBack()).toBe(false);

      await user.click(screen.getByRole('button', { name: 'Go back' }));

      await waitFor(() => expect(router.state.location.pathname).toBe('/'));
      expect(await screen.findByText('Page /')).toBeInTheDocument();
    });

    it('does not call history.back when there is no history', async () => {
      const user = userEvent.setup();
      const router = await renderNotFound({ entries: ['/does-not-exist'] });
      const back = vi.spyOn(router.history, 'back');

      await user.click(screen.getByRole('button', { name: 'Go back' }));

      await waitFor(() => expect(router.state.location.pathname).toBe('/'));
      expect(back).not.toHaveBeenCalled();
    });

    it('replaces the broken URL instead of pushing a new entry', async () => {
      const user = userEvent.setup();
      const router = await renderNotFound({ entries: ['/does-not-exist'] });

      await user.click(screen.getByRole('button', { name: 'Go back' }));

      await waitFor(() => expect(router.state.location.pathname).toBe('/'));
      expect(router.history.canGoBack()).toBe(false);
    });
  });

  describe('keyboard', () => {
    it('activates Go back with the keyboard', async () => {
      const user = userEvent.setup();
      const router = await renderNotFound({ entries: ['/does-not-exist'] });

      const button = screen.getByRole('button', { name: 'Go back' });
      button.focus();

      await user.keyboard('{Enter}');

      await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    });
  });
});
