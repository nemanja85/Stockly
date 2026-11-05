import { Link } from '@tanstack/react-router';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type SortingState,
} from '@tanstack/react-table';
import { useMemo, useState } from 'react';

import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import type { Product, StockStatus } from '../types';

type StockTableProps = {
  products: Product[];
};

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

const statusLabels: Record<StockStatus, string> = {
  'in-stock': 'In stock',
  'low-stock': 'Low stock',
  'out-of-stock': 'Out of stock',
};

const statusClasses: Record<StockStatus, string> = {
  'in-stock': 'bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300',
  'low-stock': 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  'out-of-stock': 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
};

function getStockStatus(product: Product): StockStatus {
  if (product.quantity <= 0) {
    return 'out-of-stock';
  }

  return product.quantity <= product.lowStockThreshold ? 'low-stock' : 'in-stock';
}

const columns: ColumnDef<Product>[] = [
  {
    accessorKey: 'name',
    header: 'Product',
    cell: ({ row }) => (
      <Link
        to="/products/$productId"
        params={{ productId: row.original.id }}
        className="font-medium text-blue-600 hover:underline dark:text-blue-400"
      >
        {row.original.name}
      </Link>
    ),
  },
  {
    accessorKey: 'sku',
    header: 'SKU',
  },
  {
    accessorKey: 'category',
    header: 'Category',
    cell: ({ row }) => row.original.category || 'Uncategorized',
  },
  {
    accessorKey: 'quantity',
    header: 'Quantity',
    enableGlobalFilter: false,
  },
  {
    accessorKey: 'lowStockThreshold',
    header: 'Threshold',
    enableGlobalFilter: false,
  },
  {
    accessorKey: 'price',
    header: 'Unit price',
    enableGlobalFilter: false,
    cell: ({ row }) => currency.format(row.original.price),
  },
  {
    id: 'stockValue',
    accessorFn: (product) => product.quantity * product.price,
    header: 'Stock value',
    enableGlobalFilter: false,
    cell: ({ row }) => currency.format(row.original.quantity * row.original.price),
  },
  {
    id: 'status',
    accessorFn: getStockStatus,
    header: 'Status',
    filterFn: 'equalsString',
    enableGlobalFilter: false,
    cell: ({ row }) => {
      const status = getStockStatus(row.original);

      return (
        <span
          className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${statusClasses[status]}`}
        >
          {statusLabels[status]}
        </span>
      );
    },
  },
];

export function StockTable({ products }: StockTableProps) {
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([{ id: 'quantity', desc: false }]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

  const summary = useMemo(
    () =>
      products.reduce(
        (result, product) => {
          const status = getStockStatus(product);

          result.units += product.quantity;
          result.value += product.quantity * product.price;

          if (status === 'low-stock') {
            result.lowStock += 1;
          }

          if (status === 'out-of-stock') {
            result.outOfStock += 1;
          }

          return result;
        },
        {
          units: 0,
          value: 0,
          lowStock: 0,
          outOfStock: 0,
        },
      ),
    [products],
  );

  const table = useReactTable({
    data: products,
    columns,
    getRowId: (product) => product.id,

    state: {
      globalFilter: search,
      sorting,
      columnFilters,
    },

    onGlobalFilterChange: setSearch,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,

    globalFilterFn: 'includesString',

    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),

    initialState: {
      pagination: {
        pageIndex: 0,
        pageSize: 10,
      },
    },
  });

  const filteredCount = table.getFilteredRowModel().rows.length;
  const pageCount = table.getPageCount();
  const { pageIndex, pageSize } = table.getState().pagination;

  const statusFilter = (table.getColumn('status')?.getFilterValue() as string | undefined) ?? '';

  const hasFilters = search !== '' || statusFilter !== '';

  function resetFilters() {
    setSearch('');
    setColumnFilters([]);
    table.setPageIndex(0);
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total units', value: summary.units.toLocaleString() },
          { label: 'Stock value', value: currency.format(summary.value) },
          { label: 'Low-stock products', value: summary.lowStock },
          { label: 'Out-of-stock products', value: summary.outOfStock },
        ].map(({ label, value }) => (
          <div
            key={label}
            className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>

            <p className="mt-2 text-2xl font-semibold">{value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:max-w-sm">
          <label htmlFor="stock-search" className="mb-1.5 block text-sm font-medium">
            Search inventory
          </label>

          <Input
            id="stock-search"
            type="search"
            placeholder="Name, SKU, or category…"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              table.setPageIndex(0);
            }}
          />
        </div>

        <div className="w-full sm:w-48">
          <label htmlFor="stock-status" className="mb-1.5 block text-sm font-medium">
            Status
          </label>

          <select
            id="stock-status"
            value={statusFilter}
            onChange={(event) => {
              table.getColumn('status')?.setFilterValue(event.target.value || undefined);

              table.setPageIndex(0);
            }}
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="">All statuses</option>
            <option value="in-stock">In stock</option>
            <option value="low-stock">Low stock</option>
            <option value="out-of-stock">Out of stock</option>
          </select>
        </div>

        {hasFilters && (
          <Button variant="ghost" onClick={resetFilters}>
            Clear filters
          </Button>
        )}
      </div>

      <p role="status" className="text-sm text-slate-500 dark:text-slate-400">
        {filteredCount} of {products.length} products
      </p>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Inventory quantities, prices, values, and stock statuses</caption>

          <thead className="bg-slate-50 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  const canSort = header.column.getCanSort();

                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={
                        canSort
                          ? sorted === 'asc'
                            ? 'ascending'
                            : sorted === 'desc'
                              ? 'descending'
                              : 'none'
                          : undefined
                      }
                      className="whitespace-nowrap px-4 py-3 font-medium"
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}

                          <span aria-hidden="true">{sorted === 'asc' ? '↑' : sorted === 'desc' ? '↓' : '↕'}</span>
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={table.getVisibleLeafColumns().length}
                  className="px-4 py-12 text-center text-slate-500 dark:text-slate-400"
                >
                  {products.length === 0
                    ? 'No products yet. Add a product to start tracking stock.'
                    : 'No products match your filters.'}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="whitespace-nowrap px-4 py-4">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label htmlFor="stock-page-size" className="text-sm">
            Rows per page
          </label>

          <select
            id="stock-page-size"
            value={pageSize}
            onChange={(event) => table.setPageSize(Number(event.target.value))}
            className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            {[10, 20, 50].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Page {pageCount === 0 ? 0 : pageIndex + 1} of {pageCount}
          </p>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Previous
          </Button>

          <Button variant="secondary" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
