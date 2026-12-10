import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchProduct } from '../../features/products/api';
import type { Product } from '../../features/types';
import { Route as ProductDetailsRoute } from '../../routes/_protected/products/$productId';

vi.mock('../../features/products/api', () => ({
  fetchProduct: vi.fn(),
}));

const fetchProductMock = vi.mocked(fetchProduct);

function buildProduct(overrides: Partial<Product> = {}) {
  return {
    id: '42',
    name: 'Wireless keyboard',
    sku: 'KEY-001',
    category: 'Accessories',
    price: 49.9,
    quantity: 25,
    lowStockThreshold: 5,
    ...overrides,
  } as Product;
}

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;

  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

function renderPage() {
  vi.spyOn(ProductDetailsRoute, 'useParams').mockReturnValue({ productId: '42' } as never);

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const rootRoute = createRootRoute({ component: Outlet });

  const detailsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/products/$productId',
    component: ProductDetailsRoute.options.component,
  });

  const listRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/products',
    component: () => <p>Products list</p>,
  });

  const router = createRouter({
    routeTree: rootRoute.addChildren([detailsRoute, listRoute]),
    history: createMemoryHistory({ initialEntries: ['/products/42'] }),
  });

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  return router;
}

function getDefinition(term: string) {
  return screen.getByText(term).nextElementSibling;
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ProductDetailsPage', () => {
  describe('loading', () => {
    it('shows a loading status while the product is fetched', async () => {
      fetchProductMock.mockReturnValue(new Promise(() => {}));

      renderPage();

      expect(await screen.findByRole('status')).toHaveTextContent('Loading product…');
      expect(screen.getByText('Loading product…')).toHaveClass('sr-only');
    });
  });

  describe('success', () => {
    it('shows the product name and SKU', async () => {
      fetchProductMock.mockResolvedValue(buildProduct());

      renderPage();

      expect(await screen.findByRole('heading', { level: 1, name: 'Wireless keyboard' })).toBeInTheDocument();
      expect(screen.getByText('SKU: KEY-001')).toBeInTheDocument();
    });

    it('shows category, price, quantity, and threshold', async () => {
      fetchProductMock.mockResolvedValue(buildProduct());

      renderPage();

      await screen.findByRole('heading', { level: 1 });

      expect(getDefinition('Category')).toHaveTextContent('Accessories');
      expect(getDefinition('Price')).toHaveTextContent('$49.90');
      expect(getDefinition('Quantity')).toHaveTextContent('25');
      expect(getDefinition('Low stock threshold')).toHaveTextContent('5');
    });

    it('falls back to Uncategorized when there is no category', async () => {
      fetchProductMock.mockResolvedValue(buildProduct({ category: '' }));

      renderPage();

      await screen.findByRole('heading', { level: 1 });

      expect(getDefinition('Category')).toHaveTextContent('Uncategorized');
    });

    it('links back to the products list', async () => {
      const user = userEvent.setup();

      fetchProductMock.mockResolvedValue(buildProduct());

      const router = renderPage();

      await user.click(await screen.findByRole('link', { name: /back to products/i }));

      expect(await screen.findByText('Products list')).toBeInTheDocument();
      expect(router.state.location.pathname).toBe('/products');
    });

    it('does not show an alert or loading status', async () => {
      fetchProductMock.mockResolvedValue(buildProduct());

      renderPage();

      await screen.findByRole('heading', { level: 1 });

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });
  });

  describe('stock status badge', () => {
    it.each([
      ['more than the threshold', { quantity: 6, lowStockThreshold: 5 }, 'In stock'],
      ['equal to the threshold', { quantity: 5, lowStockThreshold: 5 }, 'Low stock'],
      ['below the threshold', { quantity: 2, lowStockThreshold: 5 }, 'Low stock'],
      ['zero', { quantity: 0, lowStockThreshold: 5 }, 'Out of stock'],
      ['zero with a zero threshold', { quantity: 0, lowStockThreshold: 0 }, 'Out of stock'],
    ])('shows the right status when quantity is %s', async (_label, overrides, expected) => {
      fetchProductMock.mockResolvedValue(buildProduct(overrides));

      renderPage();

      await screen.findByRole('heading', { level: 1 });

      expect(screen.getByText(expected)).toBeInTheDocument();
    });

    it('shows only one status at a time', async () => {
      fetchProductMock.mockResolvedValue(buildProduct({ quantity: 0 }));

      renderPage();

      await screen.findByRole('heading', { level: 1 });

      expect(screen.queryByText('In stock')).not.toBeInTheDocument();
      expect(screen.queryByText('Low stock')).not.toBeInTheDocument();
    });
  });

  describe('error', () => {
    it('shows the error heading and message', async () => {
      fetchProductMock.mockRejectedValue(new Error('Product not found'));

      renderPage();

      expect(await screen.findByRole('heading', { level: 1, name: 'Could not load product' })).toBeInTheDocument();
      expect(screen.getByRole('alert')).toHaveTextContent('Product not found');
    });

    it('does not retry automatically', async () => {
      fetchProductMock.mockRejectedValue(new Error('Product not found'));

      renderPage();

      await screen.findByRole('alert');

      expect(fetchProductMock).toHaveBeenCalledTimes(1);
    });

    it('does not show product details', async () => {
      fetchProductMock.mockRejectedValue(new Error('Product not found'));

      renderPage();

      await screen.findByRole('alert');

      expect(screen.queryByText(/^SKU:/)).not.toBeInTheDocument();
      expect(screen.queryByText('Category')).not.toBeInTheDocument();
    });

    it('links back to the products list', async () => {
      fetchProductMock.mockRejectedValue(new Error('Product not found'));

      renderPage();

      await screen.findByRole('alert');

      expect(screen.getByRole('link', { name: 'Back to products' })).toHaveAttribute('href', '/products');
    });

    it('retries and shows the product after Try again', async () => {
      const user = userEvent.setup();

      fetchProductMock.mockRejectedValueOnce(new Error('Server error')).mockResolvedValueOnce(buildProduct());

      renderPage();

      await user.click(await screen.findByRole('button', { name: 'Try again' }));

      expect(await screen.findByRole('heading', { level: 1, name: 'Wireless keyboard' })).toBeInTheDocument();
      expect(fetchProductMock).toHaveBeenCalledTimes(2);
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('disables the retry button while retrying', async () => {
      const user = userEvent.setup();
      const deferred = createDeferred<Product>();

      fetchProductMock.mockRejectedValueOnce(new Error('Server error')).mockReturnValueOnce(deferred.promise);

      renderPage();

      await user.click(await screen.findByRole('button', { name: 'Try again' }));

      deferred.resolve(buildProduct());

      await waitFor(() => expect(screen.queryByRole('button', { name: 'Loading…' })).not.toBeInTheDocument());
    });

    it('stays in the error state when the retry fails again', async () => {
      const user = userEvent.setup();

      fetchProductMock
        .mockRejectedValueOnce(new Error('First failure'))
        .mockRejectedValueOnce(new Error('Second failure'));

      renderPage();

      await user.click(await screen.findByRole('button', { name: 'Try again' }));

      await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Second failure'));

      const section = screen.getByRole('heading', { name: 'Could not load product' }).closest('section');

      expect(section).not.toBeNull();
      expect(within(section as HTMLElement).getByRole('button', { name: 'Try again' })).toBeEnabled();
    });
  });
});
