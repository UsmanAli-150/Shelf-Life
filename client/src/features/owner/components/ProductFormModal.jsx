import { AnimatePresence, motion } from 'framer-motion';
import { X, ImagePlus, LoaderCircle } from 'lucide-react';

const field = 'w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-600/15';
const label = 'mb-1.5 block text-xs font-bold text-gray-600';

/** The add / edit product dialog. The Inventory page keeps all the state; this component only draws it. */
export default function ProductFormModal({ open, editing, form, setForm, categories, error, saving, onClose, onSubmit, onImageChange }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !saving && onClose()}>
          <motion.div role="dialog" aria-label={editing ? 'Edit product' : 'Add product'} onClick={(e) => e.stopPropagation()} initial={{ scale: 0.94, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.94, y: 20 }} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">{editing ? 'Edit Product' : 'Add New Product'}</h2>
                <p className="mt-1 text-sm text-gray-500">The shop price drops automatically as the expiry time gets closer.</p>
              </div>
              <button type="button" aria-label="Close" onClick={() => onClose()} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"><X size={20} /></button>
            </div>

            <form onSubmit={onSubmit} noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2 flex items-center gap-4">
                  <label className="flex h-24 w-24 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border-2 border-dashed border-gray-300 text-center text-xs text-gray-500 hover:border-green-600">
                    {form.imageUrl ? <img src={form.imageUrl} alt="Product preview" className="h-full w-full object-cover" /> : <><ImagePlus size={24} /> Upload</>}
                    <input type="file" accept="image/*" onChange={onImageChange} className="hidden" />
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

              {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}

              <div className="mt-6 flex justify-end gap-3">
                <button type="button" onClick={() => onClose()} className="rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600">Cancel</button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-green-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-green-900 disabled:opacity-60">
                  {saving && <LoaderCircle size={16} className="animate-spin" />}
                  {editing ? 'Save Changes' : 'Add Product'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
