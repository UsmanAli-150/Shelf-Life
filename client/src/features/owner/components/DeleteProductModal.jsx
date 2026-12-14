import { AnimatePresence, motion } from 'framer-motion';
import { Trash2 } from 'lucide-react';

/** "Are you sure?" dialog (instead of window.confirm). */
export default function DeleteProductModal({ product, onCancel, onConfirm }) {
  return (
    <AnimatePresence>
      {product && (
        <motion.div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div role="alertdialog" aria-label="Delete product" initial={{ scale: 0.94 }} animate={{ scale: 1 }} exit={{ scale: 0.94 }} className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500"><Trash2 size={22} /></div>
            <h2 className="mt-4 text-lg font-bold text-gray-900">Delete {product.name}?</h2>
            <p className="mt-1 text-sm text-gray-500">It will disappear from the shop. Past orders keep their history.</p>
            <div className="mt-6 flex gap-3">
              <button type="button" onClick={() => onCancel()} className="flex-1 rounded-lg border border-gray-200 py-2.5 text-sm font-semibold text-gray-600">Cancel</button>
              <button type="button" onClick={onConfirm} className="flex-1 rounded-lg bg-red-500 py-2.5 text-sm font-bold text-white hover:bg-red-600">Delete</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
