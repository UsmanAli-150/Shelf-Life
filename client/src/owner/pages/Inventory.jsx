import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useReactTable, getCoreRowModel, getSortedRowModel, getFilteredRowModel, getPaginationRowModel, flexRender } from '@tanstack/react-table';
import { Search, ArrowUpDown, ArrowUp, ArrowDown, Package, Plus, Pencil, Trash2, X, ImagePlus, LoaderCircle } from 'lucide-react';

import PageHeading from '../components/PageHeading';
import { useToast } from '../../components/ui/Toaster';
import { createOwnerProduct, updateOwnerProduct, deleteOwnerProduct } from '../../services/ownerService';
import { money, formatDate, getExpiryStatus, toLocalInput } from '../data/ownerData';

const emptyForm = { name: '', categoryId: '', quantity: '', originalPrice: '', weightGrams: '', expiresAt: '', description: '', imageUrl: '' };

const field = 'w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-600/15';
const label = 'mb-1.5 block text-xs font-bold text-gray-600';

/** Shrinks an uploaded photo to max 600px and returns it as a JPEG data URL. */
function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read this image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unable to read this image.'));
      img.onload = () => {
        const scale = Math.min(1, 600 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// Tahir: inventory table with TanStack Table (sort by expiry, filter by category, pagination)
export default function Inventory({ products = [], categories = [], refresh }) {
  const toast = useToast();
  const [globalFilter, setGlobalFilter] = useState('');
  const [category, setCategory] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const [sorting, setSorting] = useState([{ id: 'expiresAt', desc: false }]);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 6 });

  const columns = useMemo(
    () => [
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
      { accessorKey: 'quantity', header: 'Stock', cell: ({ getValue }) => (getValue() === 0 ? <span style={{ color: '#ef4444', fontWeight: 700 }}>Sold out</span> : `${getValue()} units`) },
      { accessorKey: 'originalPrice', header: 'Price', cell: ({ getValue }) => money(getValue()) },
      {
        accessorKey: 'currentPrice',
        header: 'Price Now',
        cell: ({ row }) =>
          row.original.isExpired ? '—' : (
            <span>
              <strong style={{ color: '#267344' }}>{money(row.original.currentPrice)}</strong>{' '}
              <small style={{ color: '#8a968d' }}>-{row.original.discountPercent}%</small>
            </span>
          ),
      },
      { id: 'expiresAt', accessorFn: (row) => Date.parse(row.expiresAt), header: 'Expires', cell: ({ row }) => formatDate(row.original.expiresAt) },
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
            <button type="button" title="Edit product" aria-label={`Edit ${row.original.name}`} onClick={() => handleEdit(row.original)} className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:border-green-600 hover:text-green-700">
              <Pencil size={16} />
            </button>
            <button type="button" title="Delete product" aria-label={`Delete ${row.original.name}`} onClick={() => setDeleting(row.original)} className="rounded-lg border border-gray-200 p-2 text-red-500 hover:border-red-400 hover:bg-red-50">
              <Trash2 size={16} />
            </button>
          </div>
        ),
      },
    ],
    [],
  );

  const columnFilters = useMemo(() => (category ? [{ id: 'category', value: category }] : []), [category]);

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: products,
    columns,
    state: { globalFilter, sorting, pagination, columnFilters },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    globalFilterFn: (row, columnId, filterValue) => {
      const search = String(filterValue ?? '').toLowerCase();
      return row.original.name.toLowerCase().includes(search) || String(row.original.category?.name ?? '').toLowerCase().includes(search);
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
  });

  const firstPage = () => setPagination((p) => ({ ...p, pageIndex: 0 }));

  function openAddForm() {
    setEditingId(null);
    const tomorrow = new Date(Date.now() + 24 * 3_600_000).toISOString();
    setForm({ ...emptyForm, categoryId: String(categories[0]?.id ?? ''), expiresAt: toLocalInput(tomorrow), weightGrams: '250' });
    setFormError('');
    setShowForm(true);
  }

  function handleEdit(product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      categoryId: String(product.category?.id ?? ''),
      quantity: String(product.quantity),
      originalPrice: String(product.originalPrice),
      weightGrams: String(product.weightGrams),
      expiresAt: toLocalInput(product.expiresAt),
      description: product.description || '',
      imageUrl: product.imageUrl || '',
    });
    setFormError('');
    setShowForm(true);
  }

  async function confirmDelete() {
    try {
      await deleteOwnerProduct(deleting.id);
      toast(`${deleting.name} removed from the shop.`);
      setDeleting(null);
      firstPage();
      await refresh();
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  async function handleImageChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return setFormError('Please select a valid image.');
    if (file.size > 5 * 1024 * 1024) return setFormError('Image must be smaller than 5 MB.');
    try {
      const imageUrl = await resizeImage(file);
      setForm((previous) => ({ ...previous, imageUrl }));
      setFormError('');
    } catch (e) {
      setFormError(e.message);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const body = {
      name: form.name.trim(),
      categoryId: Number(form.categoryId),
      quantity: Number(form.quantity),
      originalPrice: Number(form.originalPrice),
      weightGrams: Number(form.weightGrams),
      expiresAt: new Date(form.expiresAt).toISOString(),
      description: form.description.trim(),
      imageUrl: form.imageUrl || null,
    };

    if (!body.name || !body.categoryId || !Number.isInteger(body.quantity) || body.quantity < 0 || !Number.isInteger(body.originalPrice) || body.originalPrice <= 0) {
      return setFormError('Please enter a name, category, whole-number stock and a price above 0.');
    }
    if (!editingId && Date.parse(body.expiresAt) <= Date.now()) return setFormError('Expiry must be in the future.');

    setSaving(true);
    try {
      if (editingId) await updateOwnerProduct(editingId, body);
      else await createOwnerProduct(body);
      toast(editingId ? 'Product updated.' : `${body.name} is now live in the shop!`);
      setShowForm(false);
      setGlobalFilter('');
      setCategory('');
      firstPage();
      await refresh();
    } catch (e) {
      setFormError(e.message);
    } finally {
      setSaving(false);
    }
  }

  const visibleCount = table.getRowModel().rows.length;
  const filteredCount = table.getFilteredRowModel().rows.length;
  const pageCount = table.getPageCount();

  return (
    <>
      <PageHeading title="Inventory Management" description="Manage your food products, stock, prices and expiry times. Discounts are applied automatically." />

      <section className="panel inventory-panel">
        <div className="inventory-toolbar" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }}>
          <div className="search-box">
            <Search size={18} />
            <input type="search" aria-label="Search products" value={globalFilter} onChange={(e) => { setGlobalFilter(e.target.value); firstPage(); }} placeholder="Search products..." />
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <select className="category-select" aria-label="Filter by category" value={category} onChange={(e) => { setCategory(e.target.value); firstPage(); }}>
              <option value="">All Categories</option>
              {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
            <motion.button whileTap={{ scale: 0.95 }} type="button" onClick={openAddForm} className="inline-flex items-center gap-2 rounded-lg bg-lime-400 px-4 py-2.5 text-sm font-bold text-gray-900 hover:bg-lime-300">
              <Plus size={17} /> Add Product
            </motion.button>
          </div>
        </div>

        <div className="table-scroll">
          <table className="inventory-table">
            <thead>
              {table.getHeaderGroups().map((group) => (
                <tr key={group.id}>
                  {group.headers.map((header) => {
                    const sorted = header.column.getIsSorted();
                    return (
                      <th key={header.id}>
                        <button type="button" className="table-sort" onClick={header.column.getToggleSortingHandler()} disabled={!header.column.getCanSort()}>
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {header.column.getCanSort() && (sorted === 'asc' ? <ArrowUp size={13} /> : sorted === 'desc' ? <ArrowDown size={13} /> : <ArrowUpDown size={13} />)}
                        </button>
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {visibleCount > 0 ? (
                table.getRowModel().rows.map((row, i) => (
                  <motion.tr key={row.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}>
                    {row.getVisibleCells().map((cell) => <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}
                  </motion.tr>
                ))
              ) : (
                <tr>
                  <td colSpan={columns.length} className="empty-table">No products found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <span>Showing {visibleCount} of {filteredCount} products</span>
          <div className="pagination">
            <button type="button" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Previous</button>
            <span>Page {pagination.pageIndex + 1} of {Math.max(pageCount, 1)}</span>
            <button type="button" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>Next</button>
          </div>
        </div>
      </section>

      {/* Add / edit product */}
      <AnimatePresence>
        {showForm && (
          <motion.div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !saving && setShowForm(false)}>
            <motion.div role="dialog" aria-label={editingId ? 'Edit product' : 'Add product'} onClick={(e) => e.stopPropagation()} initial={{ scale: 0.94, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.94, y: 20 }} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
              <div className="mb-5 flex items-start justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{editingId ? 'Edit Product' : 'Add New Product'}</h2>
                  <p className="mt-1 text-sm text-gray-500">The shop price drops automatically as the expiry time gets closer.</p>
                </div>
                <button type="button" aria-label="Close" onClick={() => setShowForm(false)} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"><X size={20} /></button>
              </div>

              <form onSubmit={handleSubmit} noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2 flex items-center gap-4">
                    <label className="flex h-24 w-24 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border-2 border-dashed border-gray-300 text-center text-xs text-gray-500 hover:border-green-600">
                      {form.imageUrl ? <img src={form.imageUrl} alt="Product preview" className="h-full w-full object-cover" /> : <><ImagePlus size={24} /> Upload</>}
                      <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                    </label>
                    <div className="text-sm text-gray-500">
                      <p className="font-semibold text-gray-700">Product photo</p>
                      <p>PNG, JPG or WEBP. It is resized automatically.</p>
                      {form.imageUrl && <button type="button" className="mt-1 font-semibold text-red-500" onClick={() => setForm({ ...form, imageUrl: '' })}>Remove image</button>}
                    </div>
                  </div>

                  <div>
                    <label className={label} htmlFor="p-name">Product Name *</label>
                    <input id="p-name" className={field} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Chocolate Muffins (4)" />
                  </div>
                  <div>
                    <label className={label} htmlFor="p-cat">Category *</label>
                    <select id="p-cat" className={field} value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={label} htmlFor="p-price">Full Price (Rs.) *</label>
                    <input id="p-price" className={field} type="number" min="1" step="1" value={form.originalPrice} onChange={(e) => setForm({ ...form, originalPrice: e.target.value })} placeholder="e.g. 400" />
                  </div>
                  <div>
                    <label className={label} htmlFor="p-qty">Stock *</label>
                    <input id="p-qty" className={field} type="number" min="0" step="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} placeholder="e.g. 5" />
                  </div>
                  <div>
                    <label className={label} htmlFor="p-weight">Weight (grams)</label>
                    <input id="p-weight" className={field} type="number" min="1" step="1" value={form.weightGrams} onChange={(e) => setForm({ ...form, weightGrams: e.target.value })} />
                  </div>
                  <div>
                    <label className={label} htmlFor="p-exp">Expires at *</label>
                    <input id="p-exp" className={field} type="datetime-local" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={label} htmlFor="p-desc">Description</label>
                    <textarea id="p-desc" className={field} rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Baked this morning..." />
                  </div>
                </div>

                {formError && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{formError}</p>}

                <div className="mt-6 flex justify-end gap-3">
                  <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600">Cancel</button>
                  <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-green-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-green-900 disabled:opacity-60">
                    {saving && <LoaderCircle size={16} className="animate-spin" />}
                    {editingId ? 'Save Changes' : 'Add Product'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete confirmation (instead of window.confirm) */}
      <AnimatePresence>
        {deleting && (
          <motion.div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div role="alertdialog" aria-label="Delete product" initial={{ scale: 0.94 }} animate={{ scale: 1 }} exit={{ scale: 0.94 }} className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500"><Trash2 size={22} /></div>
              <h2 className="mt-4 text-lg font-bold text-gray-900">Delete {deleting.name}?</h2>
              <p className="mt-1 text-sm text-gray-500">It will disappear from the shop. Past orders keep their history.</p>
              <div className="mt-6 flex gap-3">
                <button type="button" onClick={() => setDeleting(null)} className="flex-1 rounded-lg border border-gray-200 py-2.5 text-sm font-semibold text-gray-600">Cancel</button>
                <button type="button" onClick={confirmDelete} className="flex-1 rounded-lg bg-red-500 py-2.5 text-sm font-bold text-white hover:bg-red-600">Delete</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
