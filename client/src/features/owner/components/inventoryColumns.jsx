import { Package, Pencil, Trash2 } from 'lucide-react';

import { getExpiryStatus } from '../data/ownerData';
import { money, formatDateTime } from '../../../shared/lib/format';

/** The columns of the inventory table (TanStack Table). The page decides what Edit and Delete do. */
export function buildInventoryColumns({ onEdit, onDelete }) {
  return [
    {
      id: 'image',
      header: 'Image',
      enableSorting: false,
      cell: ({ row }) =>
        row.original.imageUrl ? (
          <img src={row.original.imageUrl} alt={row.original.name} style={{ width: 45, height: 45, objectFit: 'cover', borderRadius: 8 }} />
        ) : (
          <div className="table-product-icon"><Package size={18} /></div>
        ),
    },
    { accessorKey: 'name', header: 'Product Name', cell: ({ row }) => <strong>{row.original.name}</strong> },
    { id: 'category', accessorFn: (row) => row.category?.name ?? '', header: 'Category', filterFn: 'equalsString' },
    { accessorKey: 'quantity', header: 'Stock', cell: ({ getValue }) => (getValue() === 0 ? <span style={{ color: 'var(--color-red-500)', fontWeight: 700 }}>Sold out</span> : `${getValue()} units`) },
    { accessorKey: 'originalPrice', header: 'Price', cell: ({ getValue }) => money(getValue()) },
    {
      accessorKey: 'currentPrice',
      header: 'Price Now',
      cell: ({ row }) =>
        row.original.isExpired ? '—' : (
          <span>
            <strong style={{ color: 'var(--color-green-800)' }}>{money(row.original.currentPrice)}</strong>{' '}
            <small style={{ color: 'var(--color-gray-400)' }}>-{row.original.discountPercent}%</small>
          </span>
        ),
    },
    { id: 'expiresAt', accessorFn: (row) => Date.parse(row.expiresAt), header: 'Expires', cell: ({ row }) => formatDateTime(row.original.expiresAt) },
    {
      id: 'status',
      header: 'Status',
      enableSorting: false,
      cell: ({ row }) => {
        const status = getExpiryStatus(row.original.expiresAt);
        return <span className={`status-badge ${status.toLowerCase()}`}>{status}</span>;
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" title="Edit product" aria-label={`Edit ${row.original.name}`} onClick={() => onEdit(row.original)} className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:border-green-600 hover:text-green-700">
            <Pencil size={16} />
          </button>
          <button type="button" title="Delete product" aria-label={`Delete ${row.original.name}`} onClick={() => onDelete(row.original)} className="rounded-lg border border-gray-200 p-2 text-red-500 hover:border-red-400 hover:bg-red-50">
            <Trash2 size={16} />
          </button>
        </div>
      ),
    },
  ];
}
