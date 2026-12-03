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

import { AppNavigation } from './AppNavigation';

type NavigationProps = Parameters<typeof AppNavigation>[0];

async function renderNavigation(initialPath = '/', props: NavigationProps = {}) {
  const rootRoute = createRootRoute({
    component: () => (
      <>
        <AppNavigation {...props} />
        <Outlet />
      </>
    ),
  });

  const paths = ['/', '/products', '/products/new', '/stock'];

  const routes = paths.map((path) =>
    createRoute({
      getParentRoute: () => rootRoute,
      path,
      component: () => <p>{`Page ${path}`}</p>,
    }),
  );

  const router = createRouter({
    routeTree: rootRoute.addChildren(routes),
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  });

  render(<RouterProvider router={router} />);

  await screen.findByRole('navigation', { name: 'Main navigation' });

  return router;
}

describe('AppNavigation', () => {
  describe('structure', () => {
    it('renders a labelled navigation landmark', async () => {
      await renderNavigation();

      expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();
    });

    it('renders links to Dashboard, Products, and Stock', async () => {
      await renderNavigation();

      expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/');
      expect(screen.getByRole('link', { name: 'Products' })).toHaveAttribute('href', '/products');
      expect(screen.getByRole('link', { name: 'Stock' })).toHaveAttribute('href', '/stock');
    });

    it('renders the links in a fixed order', async () => {
      await renderNavigation();

      const labels = screen.getAllByRole('link').map((link) => link.textContent);

      expect(labels).toEqual(['Dashboard', 'Products', 'Stock']);
    });

    it('applies the id and className to the nav element', async () => {
      await renderNavigation('/', { id: 'mobile-menu', className: 'flex-col' });

      const nav = screen.getByRole('navigation', { name: 'Main navigation' });

      expect(nav).toHaveAttribute('id', 'mobile-menu');
      expect(nav).toHaveClass('flex-col');
    });
  });

  describe('active link', () => {
    it('marks Dashboard as current on the home page', async () => {
      await renderNavigation('/');

      expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page');
      expect(screen.getByRole('link', { name: 'Products' })).not.toHaveAttribute('aria-current');
      expect(screen.getByRole('link', { name: 'Stock' })).not.toHaveAttribute('aria-current');
    });

    it('marks Products as current on /products', async () => {
      await renderNavigation('/products');

      expect(screen.getByRole('link', { name: 'Products' })).toHaveAttribute('aria-current', 'page');
      expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current');
    });

    it('keeps Products current on nested product routes', async () => {
      await renderNavigation('/products/new');

      expect(screen.getByRole('link', { name: 'Products' })).toHaveAttribute('aria-current', 'page');
    });

    it('does not keep Dashboard current on other pages', async () => {
      await renderNavigation('/stock');

      expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current');
      expect(screen.getByRole('link', { name: 'Stock' })).toHaveAttribute('aria-current', 'page');
    });

    it('styles the active link differently from inactive links', async () => {
      await renderNavigation('/products');

      expect(screen.getByRole('link', { name: 'Products' })).toHaveClass('bg-blue-50');
      expect(screen.getByRole('link', { name: 'Stock' })).not.toHaveClass('bg-blue-50');
    });

    it('updates the current link after navigating', async () => {
      const user = userEvent.setup();

      await renderNavigation('/');

      await user.click(screen.getByRole('link', { name: 'Stock' }));

      await waitFor(() => expect(screen.getByRole('link', { name: 'Stock' })).toHaveAttribute('aria-current', 'page'));
      expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current');
    });
  });

  describe('navigation', () => {
    it('navigates to the clicked page', async () => {
      const user = userEvent.setup();

      await renderNavigation('/');

      await user.click(screen.getByRole('link', { name: 'Products' }));

      expect(await screen.findByText('Page /products')).toBeInTheDocument();
    });

    it('is operable with the keyboard', async () => {
      const user = userEvent.setup();

      await renderNavigation('/');

      await user.tab();

      expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveFocus();

      await user.tab();
      await user.keyboard('{Enter}');

      expect(await screen.findByText('Page /products')).toBeInTheDocument();
    });
  });

  describe('onNavigate (mobile menu)', () => {
    it('calls onNavigate when a link is clicked', async () => {
      const user = userEvent.setup();
      const onNavigate = vi.fn();

      await renderNavigation('/', { onNavigate });

      await user.click(screen.getByRole('link', { name: 'Stock' }));

      expect(onNavigate).toHaveBeenCalledTimes(1);
    });

    it('calls onNavigate once per click', async () => {
      const user = userEvent.setup();
      const onNavigate = vi.fn();

      await renderNavigation('/', { onNavigate });

      await user.click(screen.getByRole('link', { name: 'Products' }));
      await user.click(screen.getByRole('link', { name: 'Stock' }));

      expect(onNavigate).toHaveBeenCalledTimes(2);
    });

    it('does not call onNavigate before any interaction', async () => {
      const onNavigate = vi.fn();

      await renderNavigation('/', { onNavigate });

      expect(onNavigate).not.toHaveBeenCalled();
    });

    it('works without an onNavigate callback', async () => {
      const user = userEvent.setup();

      await renderNavigation('/');

      await user.click(screen.getByRole('link', { name: 'Products' }));

      expect(await screen.findByText('Page /products')).toBeInTheDocument();
    });
  });
});
