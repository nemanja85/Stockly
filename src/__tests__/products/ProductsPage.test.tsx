import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Product } from '../../features/types';
import { Route as ProductsRoute } from '../../routes/_protected/products/index';

const { fetchProductsMock } = vi.hoisted(() => ({
  fetchProductsMock: vi.fn(),
}));

vi.mock('../../features/products/api', () => ({
  fetchProducts: fetchProductsMock,
}));

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>();

  return {
    ...actual,
    Link: ({ children, to, params: _params, ...rest }: { children: ReactNode; to: string; params?: unknown }) => (
      <a href={to} {...rest}>
        {children}
      </a>
    ),
  };
});

const ProductsPage = ProductsRoute.options.component as ComponentType;

function buildProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: '1',
    name: 'Wireless keyboard',
    sku: 'KB-001',
    category: 'Accessories',
    price: 49.9,
    quantity: 12,
    lowStockThreshold: 5,
    ...overrides,
  } as Product;
}

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ProductsPage />
    </QueryClientProvider>,
  );
}

describe('ProductsPage query states', () => {
  beforeEach(() => {
    fetchProductsMock.mockReset();
  });

  describe('loading', () => {
    it('shows a loading status and no table while fetching', async () => {
      fetchProductsMock.mockReturnValue(new Promise(() => {}));

      renderPage();

      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('replaces the status with the table once data arrives', async () => {
      const deferred = createDeferred<Product[]>();
      fetchProductsMock.mockReturnValue(deferred.promise);

      renderPage();
      expect(await screen.findByRole('status')).toBeInTheDocument();

      deferred.resolve([buildProduct()]);

      expect(await screen.findByText('Wireless keyboard')).toBeInTheDocument();
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });
  });

  describe('empty', () => {
    it('shows an empty message when there are no products', async () => {
      fetchProductsMock.mockResolvedValue([]);

      renderPage();

      expect(await screen.findByText('No products yet.')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Add product' })).toBeInTheDocument();
    });

    it('shows a no-match message when search has no results', async () => {
      const user = userEvent.setup();
      fetchProductsMock.mockResolvedValue([buildProduct()]);

      renderPage();

      await screen.findByText('Wireless keyboard');
      await user.type(screen.getByPlaceholderText(/search by name/i), 'zzz');

      expect(await screen.findByText('No products match your search.')).toBeInTheDocument();
      expect(screen.queryByText('Wireless keyboard')).not.toBeInTheDocument();
    });
  });

  describe('error', () => {
    it('shows an alert with a retry button when loading fails', async () => {
      fetchProductsMock.mockRejectedValue(new Error('Server error'));

      renderPage();

      const alert = await screen.findByRole('alert');
      expect(within(alert).getByRole('heading', { name: "Couldn't load products" })).toBeInTheDocument();
      expect(within(alert).getByRole('button', { name: 'Try again' })).toBeEnabled();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    it('recovers after a successful retry', async () => {
      const user = userEvent.setup();
      fetchProductsMock.mockRejectedValueOnce(new Error('Server error')).mockResolvedValueOnce([buildProduct()]);

      renderPage();

      await user.click(await screen.findByRole('button', { name: 'Try again' }));

      expect(await screen.findByText('Wireless keyboard')).toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(fetchProductsMock).toHaveBeenCalledTimes(2);
    });
  });

  describe('refresh', () => {
    it('keeps rows visible and disables refresh while refetching', async () => {
      const user = userEvent.setup();
      const deferred = createDeferred<Product[]>();
      fetchProductsMock.mockResolvedValueOnce([buildProduct()]).mockReturnValueOnce(deferred.promise);

      renderPage();

      await screen.findByText('Wireless keyboard');
      const refreshButton = screen.getByRole('button', { name: 'Refresh' });
      await user.click(refreshButton);

      await waitFor(() => expect(refreshButton).toBeDisabled());
      expect(screen.getByText('Wireless keyboard')).toBeInTheDocument();

      deferred.resolve([buildProduct({ name: 'Mechanical keyboard' })]);

      expect(await screen.findByText('Mechanical keyboard')).toBeInTheDocument();
      expect(refreshButton).toBeEnabled();
    });

    it('keeps stale rows and shows a warning when refresh fails', async () => {
      const user = userEvent.setup();
      fetchProductsMock.mockResolvedValueOnce([buildProduct()]).mockRejectedValueOnce(new Error('Server error'));

      renderPage();

      await screen.findByText('Wireless keyboard');
      await user.click(screen.getByRole('button', { name: 'Refresh' }));

      expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't refresh products");
      expect(screen.getByText('Wireless keyboard')).toBeInTheDocument();
    });
  });
});
