import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { createProduct } from '../../features/products/api';

export const Route = createFileRoute('/products/new')({
  component: NewProductPage,
});

function NewProductPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    name: '',
    sku: '',
    category: '',
    price: '',
    quantity: '',
    lowStockThreshold: '',
  });

  const createProductMutation = useMutation({
    mutationFn: createProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      navigate({ to: '/products' });
    },
  });

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    createProductMutation.mutate({
      name: form.name,
      sku: form.sku,
      category: form.category,
      price: Number(form.price),
      quantity: Number(form.quantity),
      lowStockThreshold: Number(form.lowStockThreshold),
    });
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Add product</h1>
      <p className="mb-6 text-slate-500 dark:text-slate-400">Create a new product and set its initial stock level.</p>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <Field
          label="Product name"
          value={form.name}
          onChange={(value) => setForm({ ...form, name: value })}
          required
        />

        <Field label="SKU" value={form.sku} onChange={(value) => setForm({ ...form, sku: value })} required />

        <Field label="Category" value={form.category} onChange={(value) => setForm({ ...form, category: value })} />

        <div className="grid gap-4 sm:grid-cols-3">
          <Field
            label="Price"
            type="number"
            value={form.price}
            onChange={(value) => setForm({ ...form, price: value })}
            required
          />

          <Field
            label="Quantity"
            type="number"
            value={form.quantity}
            onChange={(value) => setForm({ ...form, quantity: value })}
            required
          />

          <Field
            label="Low stock threshold"
            type="number"
            value={form.lowStockThreshold}
            onChange={(value) => setForm({ ...form, lowStockThreshold: value })}
            required
          />
        </div>

        <button
          type="submit"
          disabled={createProductMutation.isPending}
          className="w-full rounded-lg bg-slate-900 px-4 py-3 font-medium text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          {createProductMutation.isPending ? 'Saving…' : 'Create product'}
        </button>
      </form>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">{label}</span>

      <input
        type={type}
        value={value}
        required={required}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:border-blue-500"
      />
    </label>
  );
}
