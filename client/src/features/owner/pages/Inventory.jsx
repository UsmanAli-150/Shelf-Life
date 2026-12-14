import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useReactTable, getCoreRowModel, getSortedRowModel, getFilteredRowModel, getPaginationRowModel, flexRender } from '@tanstack/react-table';
import { Search, ArrowUpDown, ArrowUp, ArrowDown, Plus } from 'lucide-react';

import PageHeading from '../components/PageHeading';
import ProductFormModal from '../components/ProductFormModal';
import DeleteProductModal from '../components/DeleteProductModal';
import { buildInventoryColumns } from '../components/inventoryColumns';
import { resizeImage } from '../utils/resizeImage';
import { useToast } from '../../../shared/ui/Toaster';
import { createOwnerProduct, updateOwnerProduct, deleteOwnerProduct } from '../ownerService';
import { changedFields } from '../utils/changedFields';
import { toLocalInput } from '../data/ownerData';

const emptyForm = { name: '', categoryId: '', quantity: '', originalPrice: '', weightGrams: '', expiresAt: '', description: '', imageUrl: '' };

export default function Inventory({ products = [], categories = [], refresh }) {
  const toast = useToast();
  const [globalFilter, setGlobalFilter] = useState('');
  const [category, setCategory] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [openedWith, setOpenedWith] = useState(null); // the product exactly as the edit form showed it
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const [sorting, setSorting] = useState([{ id: 'expiresAt', desc: false }]);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 6 });

  const columns = useMemo(() => buildInventoryColumns({ onEdit: handleEdit, onDelete: setDeleting }), []);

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
    setOpenedWith(null);
    const tomorrow = new Date(Date.now() + 24 * 3_600_000).toISOString();
    setForm({ ...emptyForm, categoryId: String(categories[0]?.id ?? ''), expiresAt: toLocalInput(tomorrow), weightGrams: '250' });
    setFormError('');
    setShowForm(true);
  }

  function handleEdit(product) {
    setEditingId(product.id);
    setOpenedWith(product);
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
    // An unchanged expiry on an existing product is fine (so an owner can still fix the price of an expired item).
    const original = editingId ? openedWith : null;
    const expiryChanged = !original || Math.abs(Date.parse(body.expiresAt) - Date.parse(original.expiresAt)) >= 60 * 1000;
    if (expiryChanged && Date.parse(body.expiresAt) <= Date.now()) return setFormError('Expiry must be in the future.');

    setSaving(true);
    try {
      if (editingId) await updateOwnerProduct(editingId, changedFields(body, original));
      else await createOwnerProduct(body);
      toast(editingId ? 'Product updated.' : `${body.name} is now live in the shop!`);
      setShowForm(false);
      setGlobalFilter('');
      setCategory('');
      firstPage();
      await refresh();
    } catch (e) {
      setFormError(e.message);
      if (e.status === 409) refresh(); // customers changed the stock: load the real numbers in the background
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

      <ProductFormModal
        open={showForm}
        editing={editingId}
        form={form}
        setForm={setForm}
        categories={categories}
        error={formError}
        saving={saving}
        onClose={() => setShowForm(false)}
        onSubmit={handleSubmit}
        onImageChange={handleImageChange}
      />
      <DeleteProductModal product={deleting} onCancel={() => setDeleting(null)} onConfirm={confirmDelete} />
    </>
  );
}
