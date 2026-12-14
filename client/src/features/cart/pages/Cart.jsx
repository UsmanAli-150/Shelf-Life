import { useCallback, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Trash2, ShoppingBag, ShoppingCart, Timer, LoaderCircle, PiggyBank } from 'lucide-react';

import { fetchCart, removeReservation, dropExpired, selectCartItems, selectCartSubtotal, selectCartSavings } from '../cartSlice';
import SmartImage from '../../../shared/ui/SmartImage';
import EmptyState from '../../../shared/ui/EmptyState';
import CountdownTimer from '../../../shared/ui/CountdownTimer';
import { useToast } from '../../../shared/ui/Toaster';
import { money } from '../../../shared/lib/format';

// Ibtisaam: the cart. Every line is a 15-minute hold kept on the server,
// so the cart survives a page reload and is the same on every device.
function Cart() {
  const dispatch = useDispatch();
  const toast = useToast();
  const items = useSelector(selectCartItems);
  const subtotal = useSelector(selectCartSubtotal);
  const savings = useSelector(selectCartSavings);
  const removing = useSelector((state) => state.cart.removing);
  const loaded = useSelector((state) => state.cart.loaded);

  useEffect(() => {
    dispatch(fetchCart());
  }, [dispatch]);

  const handleExpire = useCallback(() => {
    dispatch(dropExpired(Date.now()));
    toast('A hold ran out and the item went back on the shelf.', 'error');
  }, [dispatch, toast]);

  const handleRemove = async (item) => {
    try {
      await dispatch(removeReservation(item.reservationId)).unwrap();
      toast(`${item.product.name} removed from your cart.`);
    } catch (message) {
      toast(String(message), 'error');
    }
  };

  if (!loaded && items.length === 0) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center text-green-800">
        <LoaderCircle className="animate-spin" size={32} />
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="min-h-screen bg-gray-50 px-6 py-16">
        <div className="mx-auto max-w-2xl">
          <EmptyState
            icon={ShoppingCart}
            title="Your cart is empty"
            text="Reserve a deal and it will be held here for 15 minutes while you check out."
            action={
              <Link to="/products" className="inline-flex items-center gap-2 rounded-xl bg-green-800 px-6 py-3 font-semibold text-white hover:bg-green-900">
                <ShoppingBag size={19} /> Explore Deals
              </Link>
            }
          />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-12">
      <div className="mx-auto max-w-6xl">
        <Link to="/products" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-green-800 hover:text-green-900">
          <ArrowLeft size={18} /> Continue Shopping
        </Link>

        <h1 className="text-3xl font-bold text-gray-900">Your Cart</h1>
        <p className="mt-2 flex items-center gap-2 text-gray-600">
          <Timer size={17} /> Each item is held for you for up to 15 minutes (less if the food expires sooner). Check out before the timer ends.
        </p>

        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <AnimatePresence initial={false}>
              {items.map((item) => (
                <motion.div
                  key={item.reservationId}
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: removing[item.reservationId] ? 0.5 : 1, y: 0 }}
                  exit={{ opacity: 0, x: -60, height: 0, marginTop: 0, padding: 0 }}
                  transition={{ duration: 0.3 }}
                  className="flex flex-col gap-5 overflow-hidden rounded-2xl bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                >
                  <SmartImage src={item.product.imageUrl} alt={item.product.name} className="h-28 w-full rounded-xl sm:w-32" />

                  <div className="flex-1">
                    <Link to={`/product/${item.product.id}`} className="text-lg font-bold text-gray-900 hover:text-green-800">
                      {item.product.name}
                    </Link>
                    <p className="mt-1 text-sm text-gray-500">{item.product.store?.name}</p>
                    <p className="mt-2 text-sm text-gray-700">
                      {item.quantity} × <strong className="text-green-800">{money(item.unitPrice)}</strong>{' '}
                      <span className="text-gray-400 line-through">{money(item.product.originalPrice)}</span>
                    </p>
                    <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-gray-500">
                      Hold ends in <CountdownTimer expiresAt={item.expiresAt} onExpire={handleExpire} />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-6 sm:flex-col sm:items-end">
                    <span className="text-xl font-bold text-green-800">{money(item.lineTotal)}</span>
                    <button
                      type="button"
                      onClick={() => handleRemove(item)}
                      disabled={removing[item.reservationId]}
                      aria-label={`Remove ${item.product.name}`}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 size={17} /> Remove
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <motion.aside layout className="h-fit rounded-2xl bg-white p-6 shadow-sm lg:sticky lg:top-24">
            <h2 className="text-xl font-bold text-gray-900">Order Summary</h2>
            <div className="mt-6 space-y-4 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Items</span>
                <span>{items.reduce((n, i) => n + i.quantity, 0)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Pickup</span>
                <span className="font-semibold text-green-700">Free</span>
              </div>
              <div className="flex justify-between border-t border-gray-100 pt-4 text-lg font-bold text-gray-900">
                <span>Total</span>
                <motion.span key={subtotal} initial={{ scale: 1.15 }} animate={{ scale: 1 }} data-testid="cart-total">
                  {money(subtotal)}
                </motion.span>
              </div>
            </div>

            {savings > 0 && (
              <div className="mt-5 flex items-center gap-3 rounded-xl bg-green-50 p-4 text-sm text-green-800">
                <PiggyBank size={22} />
                <span>
                  You are saving <strong>{money(savings)}</strong> on this order!
                </span>
              </div>
            )}

            <Link to="/checkout" className="mt-6 flex w-full items-center justify-center rounded-xl bg-green-800 px-5 py-4 font-bold text-white transition hover:bg-green-900">
              Proceed to Checkout
            </Link>
          </motion.aside>
        </div>
      </div>
    </main>
  );
}

export default Cart;
