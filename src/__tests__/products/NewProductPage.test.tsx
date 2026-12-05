import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createProduct } from '../../features/products/api';
import { Route as NewProductRoute } from '../../routes/_protected/products/new';

vi.mock('../../features/products/api', () => ({
  createProduct: vi.fn(),
}));

const createProductMock = vi.mocked(createProduct);

type User = ReturnType<typeof userEvent.setup>;

const validValues = {
  name: 'Wireless keyboard',
  sku: 'KEY-001',
  category: 'Accessories',
  price: '49.99',
  quantity: '25',
  lowStockThreshold: '5',
};

async function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');

  const rootRoute = createRootRoute({ component: Outlet });

  const newRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/products/new',
    component: NewProductRoute.options.component,
  });

  const listRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/products',
    component: () => <p>Products list</p>,
  });

  const router = createRouter({
    routeTree: rootRoute.addChildren([newRoute, listRoute]),
    history: createMemoryHistory({ initialEntries: ['/products/new'] }),
  });

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  await screen.findByRole('heading', { name: 'Add product' });

  return { router, invalidateQueries };
}

const fields = {
  name: () => screen.getByLabelText(/product name/i),
  sku: () => screen.getByLabelText(/sku/i),
  category: () => screen.getByLabelText(/category/i),
  price: () => screen.getByLabelText(/price/i),
  quantity: () => screen.getByLabelText(/^quantity/i),
  threshold: () => screen.getByLabelText(/low stock threshold/i),
};

async function fillForm(user: User, overrides: Partial<typeof validValues> = {}) {
  const values = { ...validValues, ...overrides };

  const entries: [HTMLElement, string][] = [
    [fields.name(), values.name],
    [fields.sku(), values.sku],
    [fields.category(), values.category],
    [fields.price(), values.price],
    [fields.quantity(), values.quantity],
    [fields.threshold(), values.lowStockThreshold],
  ];

  for (const [input, value] of entries) {
    if (value) {
      await user.type(input, value);
    }
  }
}

function submit(user: User) {
  return user.click(screen.getByRole('button', { name: 'Create product' }));
}

const createdProduct = {
  id: '1',
  ...validValues,
  price: 49.99,
  quantity: 25,
  lowStockThreshold: 5,
} as unknown as Awaited<ReturnType<typeof createProduct>>;

beforeEach(() => {
  vi.clearAllMocks();
});

describe('NewProductPage', () => {
  describe('rendering', () => {
    it('renders the heading and all fields', async () => {
      await renderPage();

      expect(screen.getByRole('heading', { level: 1, name: 'Add product' })).toBeInTheDocument();

      Object.values(fields).forEach((getField) => {
        expect(getField()).toBeInTheDocument();
      });

      expect(screen.getByRole('button', { name: 'Create product' })).toBeInTheDocument();
    });

    it('marks the required fields', async () => {
      await renderPage();

      expect(fields.name()).toBeRequired();
      expect(fields.sku()).toBeRequired();
      expect(fields.price()).toBeRequired();
      expect(fields.quantity()).toBeRequired();
      expect(fields.threshold()).toBeRequired();
      expect(fields.category()).not.toBeRequired();
    });
  });

  describe('validation', () => {
    it('blocks submission when the form is empty', async () => {
      const user = userEvent.setup();

      await renderPage();
      await submit(user);

      expect(fields.name()).toBeInvalid();
      expect(createProductMock).not.toHaveBeenCalled();
    });

    it('blocks submission when SKU is missing', async () => {
      const user = userEvent.setup();

      await renderPage();
      await fillForm(user, { sku: '' });
      await submit(user);

      expect(fields.sku()).toBeInvalid();
      expect(createProductMock).not.toHaveBeenCalled();
    });

    it('rejects a negative price', async () => {
      const user = userEvent.setup();

      await renderPage();
      await fillForm(user, { price: '-5' });
      await submit(user);

      expect(fields.price()).toBeInvalid();
      expect(createProductMock).not.toHaveBeenCalled();
    });

    it('rejects a fractional quantity', async () => {
      const user = userEvent.setup();

      await renderPage();
      await fillForm(user, { quantity: '2.5' });
      await submit(user);

      expect(fields.quantity()).toBeInvalid();
      expect(createProductMock).not.toHaveBeenCalled();
    });

    it('rejects a negative low stock threshold', async () => {
      const user = userEvent.setup();

      await renderPage();
      await fillForm(user, { lowStockThreshold: '-1' });
      await submit(user);

      expect(fields.threshold()).toBeInvalid();
      expect(createProductMock).not.toHaveBeenCalled();
    });

    it('allows a price with two decimals', async () => {
      const user = userEvent.setup();

      await renderPage();
      await fillForm(user);

      expect(fields.price()).toBeValid();
    });

    it('does not require a category', async () => {
      const user = userEvent.setup();

      createProductMock.mockResolvedValue(createdProduct);

      await renderPage();
      await fillForm(user, { category: '' });
      await submit(user);

      await waitFor(() => expect(createProductMock).toHaveBeenCalledTimes(1));
    });
  });

  describe('submission', () => {
    it('sends the values with numbers converted', async () => {
      const user = userEvent.setup();

      createProductMock.mockResolvedValue(createdProduct);

      await renderPage();
      await fillForm(user);
      await submit(user);

      await waitFor(() => expect(createProductMock).toHaveBeenCalledTimes(1));

      expect(createProductMock.mock.calls[0][0]).toEqual({
        name: 'Wireless keyboard',
        sku: 'KEY-001',
        category: 'Accessories',
        price: 49.99,
        quantity: 25,
        lowStockThreshold: 5,
      });
    });

    it('sends an empty category as an empty string', async () => {
      const user = userEvent.setup();

      createProductMock.mockResolvedValue(createdProduct);

      await renderPage();
      await fillForm(user, { category: '' });
      await submit(user);

      await waitFor(() => expect(createProductMock).toHaveBeenCalledTimes(1));

      expect(createProductMock.mock.calls[0][0]).toMatchObject({ category: '' });
    });

    it('shows a loading state while saving', async () => {
      const user = userEvent.setup();

      createProductMock.mockReturnValue(new Promise(() => {}));

      await renderPage();
      await fillForm(user);
      await submit(user);

      expect(await screen.findByRole('button', { name: /saving/i })).toBeInTheDocument();
    });

    it('refreshes the products list and navigates after success', async () => {
      const user = userEvent.setup();

      createProductMock.mockResolvedValue(createdProduct);

      const { router, invalidateQueries } = await renderPage();

      await fillForm(user);
      await submit(user);

      expect(await screen.findByText('Products list')).toBeInTheDocument();
      expect(router.state.location.pathname).toBe('/products');
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['products'] });
    });
  });

  describe('server errors', () => {
    it('shows the server error message in an alert', async () => {
      const user = userEvent.setup();

      createProductMock.mockRejectedValue(new Error('A product with this SKU already exists.'));

      await renderPage();
      await fillForm(user);
      await submit(user);

      expect(await screen.findByRole('alert')).toHaveTextContent('A product with this SKU already exists.');
    });

    it('stays on the page and keeps the entered values after an error', async () => {
      const user = userEvent.setup();

      createProductMock.mockRejectedValue(new Error('Failed to create product'));

      const { router, invalidateQueries } = await renderPage();

      await fillForm(user);
      await submit(user);

      await screen.findByRole('alert');

      expect(router.state.location.pathname).toBe('/products/new');
      expect(invalidateQueries).not.toHaveBeenCalled();
      expect(fields.name()).toHaveValue('Wireless keyboard');
      expect(fields.sku()).toHaveValue('KEY-001');
      expect(fields.price()).toHaveValue(49.99);
    });

    it('does not show an alert before submitting', async () => {
      await renderPage();

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });
});
