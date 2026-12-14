import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { PackageCheck, ChevronDown, ReceiptText, Leaf, Gift } from 'lucide-react';

import { fetchOrders, selectOrders, selectOrdersLoading } from '../ordersSlice';
import EmptyState from '../../../shared/ui/EmptyState';
import { Skeleton } from '../../../shared/ui/Skeleton';
import { money, formatDateTime, paymentLabels, kg } from '../../../shared/lib/format';

const statusStyles = {
  confirmed: 'bg-green-100 text-green-800',
  collected: 'bg-blue-100 text-blue-800',
  completed: 'bg-blue-100 text-blue-800',
  cancelled: 'bg-gray-100 text-gray-600',
};

function OrderCard({ order, index }) {
  const [open, setOpen] = useState(index === 0);
  const grams = order.items.reduce((n, i) => n + (i.weightGrams || 0) * i.quantity, 0);

  return (
    <motion.article layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 6) * 0.05 }} className="overflow-hidden rounded-2xl bg-white shadow-sm">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full flex-wrap items-center justify-between gap-4 p-5 text-left">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-green-800">
            {order.items.some((i) => i.mysteryBoxId) ? <Gift size={22} /> : <ReceiptText size={22} />}
          </span>
          <div>
            <p className="font-bold text-gray-900">{order.code}</p>
            <p className="text-sm text-gray-500">{formatDateTime(order.createdAt)}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${statusStyles[order.status] || statusStyles.confirmed}`}>{order.status}</span>
          <span className="text-lg font-bold text-green-800">{money(order.total)}</span>
          <motion.span animate={{ rotate: open ? 180 : 0 }}>
            <ChevronDown size={20} className="text-gray-400" />
          </motion.span>
        </div>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="border-t border-gray-100">
            <div className="grid gap-6 p-5 md:grid-cols-3">
              <ul className="space-y-2 text-sm md:col-span-2">
                {order.items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-3 text-gray-600">
                    <span>{item.quantity} × {item.name}</span>
                    <span className="font-semibold text-gray-800">{money(item.unitPrice * item.quantity)}</span>
                  </li>
                ))}
                <li className="flex items-center gap-2 pt-2 text-xs font-semibold text-green-700">
                  <Leaf size={14} /> {kg(grams)} of food rescued
                </li>
              </ul>
              <div className="rounded-xl border-2 border-dashed border-green-200 bg-green-50 p-4 text-center">
                <p className="text-xs font-semibold uppercase tracking-widest text-green-700">Pickup code</p>
                <p className="mt-1 text-3xl font-extrabold tracking-[0.25em] text-green-900">{order.pickupCode}</p>
                <p className="mt-2 text-xs text-gray-500">{paymentLabels[order.paymentMethod]} · {order.paymentStatus === 'paid' ? 'Paid' : 'Pay at pickup'}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}

// Ibtisaam: order history
function Orders() {
  const dispatch = useDispatch();
  const orders = useSelector(selectOrders);
  const loading = useSelector(selectOrdersLoading);
  const loaded = useSelector((state) => state.orders.loaded);
  const error = useSelector((state) => state.orders.error);

  useEffect(() => {
    dispatch(fetchOrders());
  }, [dispatch]);

  const totalSpent = orders.reduce((n, o) => n + o.total, 0);
  const totalKg = orders.reduce((n, o) => n + o.items.reduce((m, i) => m + (i.weightGrams || 0) * i.quantity, 0), 0);

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-12">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-bold text-gray-900">My Orders</h1>
        <p className="mt-2 text-gray-600">Your rescued food and pickup codes.</p>

        {orders.length > 0 && (
          <div className="mt-6 grid grid-cols-3 gap-4">
            {[
              ['Orders', orders.length],
              ['Spent', money(totalSpent)],
              ['Food rescued', kg(totalKg)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-white p-4 text-center shadow-sm">
                <p className="text-xl font-bold text-green-800">{value}</p>
                <p className="text-xs text-gray-500">{label}</p>
              </div>
            ))}
          </div>
        )}

        <div className="mt-8 space-y-4">
          {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>}
          {loading && !loaded ? (
            [0, 1, 2].map((i) => <Skeleton key={i} className="h-24 rounded-2xl" />)
          ) : orders.length === 0 ? (
            <EmptyState
              icon={PackageCheck}
              title="No orders yet"
              text="When you check out, your order and pickup code will appear here."
              action={<Link to="/products" className="rounded-xl bg-green-800 px-6 py-3 font-semibold text-white">Find a deal</Link>}
            />
          ) : (
            orders.map((order, i) => <OrderCard key={order.id} order={order} index={i} />)
          )}
        </div>
      </div>
    </main>
  );
}

export default Orders;
