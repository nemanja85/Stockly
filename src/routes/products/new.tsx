import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { Button } from '../../components/Button';
import { FormField } from '../../components/FormField';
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
        <FormField
          label="Product name"
          name="name"
          value={form.name}
          onChange={(event) =>
            setForm((current) => ({
              ...current,
              name: event.target.value,
            }))
          }
          placeholder="e.g. Wireless keyboard"
          required
        />

        <FormField
          label="SKU"
          name="sku"
          value={form.sku}
          onChange={(event) =>
            setForm((current) => ({
              ...current,
              sku: event.target.value,
            }))
          }
          placeholder="e.g. KEY-001"
          description="A unique identifier for this product."
          required
        />

        <FormField
          label="Category"
          name="category"
          value={form.category}
          onChange={(event) =>
            setForm((current) => ({
              ...current,
              category: event.target.value,
            }))
          }
          placeholder="e.g. Accessories"
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField
            label="Price"
            name="price"
            type="number"
            min={0}
            step="0.01"
            value={form.price}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                price: event.target.value,
              }))
            }
            required
          />

          <FormField
            label="Quantity"
            name="quantity"
            type="number"
            min={0}
            step={1}
            value={form.quantity}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                quantity: event.target.value,
              }))
            }
            required
          />

          <FormField
            label="Low stock threshold"
            name="lowStockThreshold"
            type="number"
            min={0}
            step={1}
            value={form.lowStockThreshold}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                lowStockThreshold: event.target.value,
              }))
            }
            required
          />
        </div>

        <Button type="submit" isLoading={createProductMutation.isPending} loadingText="Saving…" className="w-full">
          Create product
        </Button>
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
