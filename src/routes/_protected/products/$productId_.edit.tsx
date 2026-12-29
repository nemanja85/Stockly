import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';

import { Button } from '../../../components/Button';
import { fetchProduct, updateProduct, updateProductStock } from '../../../features/products/api';
import type { Product, UpdateProduct } from '../../../features/types';
import { Spinner } from '../../../components/Spinner';

export const Route = createFileRoute('/_protected/products/$productId_/edit')({
  component: EditProductPage,
});

type FieldErrors = Record<string, string | undefined>;

const panelClass = 'space-y-6 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900';

const inputClass =
  'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 aria-[invalid=true]:border-red-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';

type FieldProps = {
  name: string;
  label: string;
  defaultValue?: string | number;
  error?: string;
  hint?: string;
  type?: string;
  step?: string;
  min?: number;
  required?: boolean;
};

function Field({ name, label, defaultValue, error, hint, type = 'text', step, min, required }: FieldProps) {
  const hintId = `${name}-hint`;
  const errorId = `${name}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div>
      <label htmlFor={name} className="text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
      </label>

      <input
        id={name}
        name={name}
        type={type}
        step={step}
        min={min}
        defaultValue={defaultValue}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={inputClass}
      />

      {hint && (
        <p id={hintId} className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      )}

      {error && (
        <p id={errorId} className="mt-1 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
      {message}
    </p>
  );
}

function parseDetailsForm(form: FormData): { values: UpdateProduct; errors: FieldErrors } {
  const errors: FieldErrors = {};

  const name = String(form.get('name') ?? '').trim();
  const sku = String(form.get('sku') ?? '').trim();
  const category = String(form.get('category') ?? '').trim();
  const price = Number(form.get('price'));
  const lowStockThreshold = Number(form.get('lowStockThreshold'));

  if (!name) errors.name = 'Name is required.';
  if (!sku) errors.sku = 'SKU is required.';
  if (!Number.isFinite(price) || price < 0) errors.price = 'Price must be 0 or more.';
  if (!Number.isInteger(lowStockThreshold) || lowStockThreshold < 0) {
    errors.lowStockThreshold = 'Threshold must be a whole number, 0 or more.';
  }

  return { values: { name, sku, category, price, lowStockThreshold }, errors };
}

function ProductDetailsForm({ product, productId }: { product: Product; productId: string }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const mutation = useMutation({
    meta: { showsOwnError: true },
    mutationFn: (input: UpdateProduct) => updateProduct(productId, input),
    onSuccess: async (updated) => {
      queryClient.setQueryData(['product', productId], updated);
      await queryClient.invalidateQueries({ queryKey: ['products'] });
      await navigate({ to: '/products/$productId', params: { productId } });
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const { values, errors } = parseDetailsForm(new FormData(event.currentTarget));

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    mutation.mutate(values);
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-labelledby="details-heading" className={panelClass}>
      <h2 id="details-heading" className="text-lg font-semibold text-slate-900 dark:text-white">
        Product details
      </h2>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="name" label="Name" defaultValue={product.name} error={fieldErrors.name} required />
        <Field name="sku" label="SKU" defaultValue={product.sku} error={fieldErrors.sku} required />
        <Field name="category" label="Category" defaultValue={product.category ?? ''} />
        <Field
          name="price"
          label="Price (USD)"
          type="number"
          step="0.01"
          min={0}
          defaultValue={product.price}
          error={fieldErrors.price}
          required
        />
        <Field
          name="lowStockThreshold"
          label="Low stock threshold"
          type="number"
          min={0}
          defaultValue={product.lowStockThreshold}
          error={fieldErrors.lowStockThreshold}
          required
        />
      </div>

      {mutation.isError && <ErrorMessage message={mutation.error.message} />}

      <div className="flex gap-3">
        <Button type="submit" isLoading={mutation.isPending} loadingText="Saving…">
          Save changes
        </Button>

        <Link
          to="/products/$productId"
          params={{ productId }}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}

function StockAdjustmentForm({ product, productId }: { product: Product; productId: string }) {
  const queryClient = useQueryClient();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [successMessage, setSuccessMessage] = useState('');

  const mutation = useMutation({
    meta: { showsOwnError: true },
    mutationFn: updateProductStock,
    onSuccess: async (updated) => {
      queryClient.setQueryData(['product', productId], updated);
      await queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formElement = event.currentTarget;
    const form = new FormData(formElement);

    const quantityChange = Number(form.get('quantityChange'));
    const note = String(form.get('note') ?? '').trim();
    const errors: FieldErrors = {};

    if (!Number.isInteger(quantityChange) || quantityChange === 0) {
      errors.quantityChange = 'Enter a whole number other than 0.';
    } else if (product.quantity + quantityChange < 0) {
      errors.quantityChange = `Stock cannot go below 0. You can remove at most ${product.quantity}.`;
    }

    if (!note) {
      errors.note = 'A note is required.';
    }

    setFieldErrors(errors);
    setSuccessMessage('');

    if (Object.keys(errors).length > 0) {
      return;
    }

    mutation.mutate(
      { productId, quantityChange, note },
      {
        onSuccess: (updated) => {
          formElement.reset();
          setSuccessMessage(`Stock updated. New quantity: ${updated.quantity}.`);
        },
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-labelledby="stock-heading" className={panelClass}>
      <div>
        <h2 id="stock-heading" className="text-lg font-semibold text-slate-900 dark:text-white">
          Adjust stock
        </h2>

        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Current quantity: <span className="font-semibold">{product.quantity}</span>
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          name="quantityChange"
          label="Quantity change"
          type="number"
          step="1"
          hint="Use a negative number to remove units."
          error={fieldErrors.quantityChange}
          required
        />
        <Field name="note" label="Note" error={fieldErrors.note} hint="Why is the stock changing?" required />
      </div>

      {mutation.isError && <ErrorMessage message={mutation.error.message} />}

      {successMessage && (
        <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">
          {successMessage}
        </p>
      )}

      <Button type="submit" variant="secondary" isLoading={mutation.isPending} loadingText="Updating…">
        Update stock
      </Button>
    </form>
  );
}

function EditProductPage() {
  const { productId } = Route.useParams();

  const {
    data: product,
    isPending,
    isError,
    error,
  } = useQuery({
    queryKey: ['product', productId],
    queryFn: () => fetchProduct(productId),
    retry: false,
  });

  if (isPending) {
    return (
      <div className="flex justify-center py-16">
        <Spinner size="lg" label="Loading product…" />
      </div>
    );
  }

  if (isError) {
    return (
      <section
        role="alert"
        className="rounded-xl border border-red-200 bg-white p-6 dark:border-red-900 dark:bg-slate-900"
      >
        <h1 className="text-xl font-semibold">Could not load product</h1>
        <p className="mt-2 text-red-600 dark:text-red-400">{error.message}</p>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/products/$productId"
        params={{ productId }}
        className="inline-flex text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
      >
        <span aria-hidden="true">← </span>Back to product
      </Link>

      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Edit {product.name}</h1>

      <ProductDetailsForm product={product} productId={productId} />
      <StockAdjustmentForm product={product} productId={productId} />
    </div>
  );
}
