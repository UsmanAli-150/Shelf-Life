import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useReactTable, getCoreRowModel, getSortedRowModel, getPaginationRowModel, flexRender } from '@tanstack/react-table';
import { ArrowUp, ArrowDown, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';

import CountdownTimer from '../../../shared/ui/CountdownTimer';
import ReserveButton from '../../cart/components/ReserveButton';
import SmartImage from '../../../shared/ui/SmartImage';
import { money } from '../../../shared/lib/format';

/**
 * Maira / Tahir: the product list from the backend shown with TanStack Table
 * (Week 13). Search and category filtering happen on the server; sorting and
 * pagination happen here in the table.
 */
export default function ProductTable({ products }) {
  const [sorting, setSorting] = useState([{ id: 'expiresAt', desc: false }]);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 8 });

  const columns = useMemo(
    () => [
      {
        accessorKey: 'name',
        header: 'Product',
        cell: ({ row }) => (
          <Link to={`/product/${row.original.id}`} className="flex items-center gap-3 font-semibold text-gray-900 hover:text-green-800">
            <SmartImage src={row.original.imageUrl} alt="" className="h-12 w-12 shrink-0 rounded-lg" />
            <span>
              {row.original.name}
              <span className="block text-xs font-normal text-gray-500">{row.original.store?.name}</span>
            </span>
          </Link>
        ),
      },
      { id: 'category', accessorFn: (row) => row.category?.name ?? '', header: 'Category' },
      {
        accessorKey: 'currentPrice',
        header: 'Price',
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            <strong className="text-green-800">{money(row.original.currentPrice)}</strong>{' '}
            <span className="text-xs text-gray-400 line-through">{money(row.original.originalPrice)}</span>
          </span>
        ),
      },
      {
        accessorKey: 'discountPercent',
        header: 'Off',
        cell: ({ getValue }) => <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-bold text-green-800">{getValue()}%</span>,
      },
      { id: 'expiresAt', accessorFn: (row) => Date.parse(row.expiresAt), header: 'Time left', cell: ({ row }) => <CountdownTimer expiresAt={row.original.expiresAt} /> },
      { accessorKey: 'quantity', header: 'Stock' },
      { id: 'reserve', header: '', enableSorting: false, cell: ({ row }) => <ReserveButton product={row.original} compact /> },
    ],
    [],
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: products,
    columns,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm" aria-label="Products">
          <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <th key={header.id} className="px-4 py-3 font-semibold">
                      {header.column.getCanSort() ? (
                        <button type="button" onClick={header.column.getToggleSortingHandler()} className="inline-flex items-center gap-1 uppercase hover:text-green-800">
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {sorted === 'asc' ? <ArrowUp size={13} /> : sorted === 'desc' ? <ArrowDown size={13} /> : <ArrowUpDown size={13} className="opacity-40" />}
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
          <tbody>
            {table.getRowModel().rows.map((row, i) => (
              <motion.tr key={row.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }} className="border-t border-gray-100 hover:bg-green-50/40">
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-3">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between border-t border-gray-100 px-4 py-3 text-sm text-gray-500">
        <span>
          Page {pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}
        </span>
        <div className="flex gap-2">
          <button type="button" aria-label="Previous page" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} className="rounded-lg border border-gray-200 p-2 disabled:opacity-40">
            <ChevronLeft size={16} />
          </button>
          <button type="button" aria-label="Next page" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} className="rounded-lg border border-gray-200 p-2 disabled:opacity-40">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
