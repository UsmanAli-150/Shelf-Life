import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, CreditCard, Smartphone, Wallet, Banknote, ShieldCheck, LoaderCircle, CheckCircle2, Store } from 'lucide-react';

import { fetchCart, selectCartItems, selectCartSubtotal, selectCartSavings } from '../features/cart/cartSlice';
import { createOrder } from '../features/orders/ordersSlice';
import { money } from '../lib/format';

const METHODS = [
  { id: 'card', label: 'Debit / Credit Card', icon: CreditCard, note: 'Visa or Mastercard' },
  { id: 'jazzcash', label: 'JazzCash', icon: Smartphone, note: 'Mobile wallet' },
  { id: 'easypaisa', label: 'EasyPaisa', icon: Wallet, note: 'Mobile wallet' },
  { id: 'cash', label: 'Pay at Pickup', icon: Banknote, note: 'Cash at the store counter' },
];

const digits = (value) => value.replace(/\D/g, '');

// Usman: checkout with the mock payment gateway. Nothing is really charged.
function Checkout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const items = useSelector(selectCartItems);
  const subtotal = useSelector(selectCartSubtotal);
  const savings = useSelector(selectCartSavings);
  const user = useSelector((state) => state.auth.user);
  const submitting = useSelector((state) => state.orders.submitting);

  const [method, setMethod] = useState('card');
  const [card, setCard] = useState({ number: '', expiry: '', cvc: '' });
  const [wallet, setWallet] = useState('');
  const [error, setError] = useState('');
  const [placed, setPlaced] = useState(null);

  useEffect(() => {
    dispatch(fetchCart());
  }, [dispatch]);

  const validate = () => {
    if (method === 'card') {
      if (digits(card.number).length !== 16) return 'Enter a 16-digit card number (any number works in this demo).';
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry)) return 'Enter the expiry date as MM/YY.';
      if (digits(card.cvc).length !== 3) return 'Enter the 3-digit CVC.';
    }
    if ((method === 'jazzcash' || method === 'easypaisa') && !/^03\d{9}$/.test(digits(wallet))) {
      return 'Enter your mobile number like 03001234567.';
    }
    return '';
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const problem = validate();
    setError(problem);
    if (problem) return;

    try {
      const order = await dispatch(createOrder({ paymentMethod: method })).unwrap();
      setPlaced(order);
    } catch (message) {
      setError(String(message));
    }
  };

  if (placed) {
    return (
      <main className="flex min-h-[80vh] items-center justify-center bg-gray-50 px-6 py-16">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md rounded-3xl bg-white p-10 text-center shadow-xl">
          <motion.div
            initial={{ scale: 0, rotate: -90 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.15 }}
            className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-green-700"
          >
            <CheckCircle2 size={44} />
          </motion.div>
          <h1 className="mt-6 text-2xl font-bold text-gray-900">Order confirmed!</h1>
          <p className="mt-2 text-gray-500">
            Order <strong className="text-gray-800">{placed.code}</strong> · {money(placed.total)}
          </p>

          <div className="mt-7 rounded-2xl border-2 border-dashed border-green-300 bg-green-50 p-6">
            <p className="text-sm font-semibold uppercase tracking-widest text-green-700">Pickup code</p>
            <p className="mt-2 text-5xl font-extrabold tracking-[0.3em] text-green-900" data-testid="pickup-code">
              {placed.pickupCode}
            </p>
            <p className="mt-3 text-xs text-gray-500">Show this code at the store counter to collect your food.</p>
          </div>

          <p className="mt-5 text-sm text-gray-500">
            Payment: {placed.paymentStatus === 'paid' ? `paid (${placed.paymentReference})` : 'pay at pickup'}
          </p>

          <div className="mt-7 flex gap-3">
            <button type="button" onClick={() => navigate('/orders')} className="flex-1 rounded-xl bg-green-800 px-5 py-3 font-bold text-white hover:bg-green-900">
              My Orders
            </button>
            <Link to="/products" className="flex-1 rounded-xl border border-green-800 px-5 py-3 font-bold text-green-900 hover:bg-green-50">
              More Deals
            </Link>
          </div>
        </motion.div>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Nothing to check out</h1>
        <p className="mt-2 text-gray-500">Your cart is empty or your holds have run out.</p>
        <Link to="/products" className="mt-6 rounded-xl bg-green-800 px-6 py-3 font-semibold text-white">Explore Deals</Link>
      </main>
    );
  }

  const input = 'w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-600/15';

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-12">
      <div className="mx-auto max-w-6xl">
        <Link to="/cart" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-green-800 hover:text-green-900">
          <ArrowLeft size={18} /> Back to Cart
        </Link>

        <h1 className="text-3xl font-bold text-gray-900">Checkout</h1>
        <p className="mt-2 text-gray-600">Pay now or at the counter, then collect your food with a pickup code.</p>

        <form onSubmit={handleSubmit} className="mt-8 grid gap-8 lg:grid-cols-3" noValidate>
          <section className="rounded-2xl bg-white p-6 shadow-sm lg:col-span-2">
            <h2 className="text-xl font-bold text-gray-900">Payment Method</h2>
            <p className="mt-1 text-sm text-gray-500">Picking up as <strong>{user?.name}</strong> ({user?.email})</p>

            <div role="radiogroup" aria-label="Payment method" className="mt-6 grid gap-3 sm:grid-cols-2">
              {METHODS.map(({ id, label, icon: Icon, note }) => {
                const active = method === id;
                return (
                  <motion.button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      setMethod(id);
                      setError('');
                    }}
                    className={`flex items-center gap-4 rounded-xl border-2 p-4 text-left transition ${active ? 'border-green-700 bg-green-50' : 'border-gray-100 hover:border-green-200'}`}
                  >
                    <span className={`flex h-11 w-11 items-center justify-center rounded-lg ${active ? 'bg-green-800 text-white' : 'bg-gray-100 text-gray-600'}`}>
                      <Icon size={21} />
                    </span>
                    <span>
                      <span className="block font-bold text-gray-900">{label}</span>
                      <span className="text-xs text-gray-500">{note}</span>
                    </span>
                  </motion.button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div key={method} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="mt-6">
                {method === 'card' && (
                  <div className="grid gap-4 sm:grid-cols-4">
                    <label className="sm:col-span-2">
                      <span className="mb-2 block text-sm font-semibold text-gray-700">Card number</span>
                      <input className={input} inputMode="numeric" placeholder="4242 4242 4242 4242" value={card.number}
                        onChange={(e) => setCard({ ...card, number: digits(e.target.value).slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ') })} />
                    </label>
                    <label>
                      <span className="mb-2 block text-sm font-semibold text-gray-700">Expiry</span>
                      <input className={input} placeholder="MM/YY" value={card.expiry}
                        onChange={(e) => setCard({ ...card, expiry: digits(e.target.value).slice(0, 4).replace(/(\d{2})(?=\d)/, '$1/') })} />
                    </label>
                    <label>
                      <span className="mb-2 block text-sm font-semibold text-gray-700">CVC</span>
                      <input className={input} inputMode="numeric" placeholder="123" value={card.cvc}
                        onChange={(e) => setCard({ ...card, cvc: digits(e.target.value).slice(0, 3) })} />
                    </label>
                  </div>
                )}
                {(method === 'jazzcash' || method === 'easypaisa') && (
                  <label className="block max-w-sm">
                    <span className="mb-2 block text-sm font-semibold text-gray-700">{method === 'jazzcash' ? 'JazzCash' : 'EasyPaisa'} mobile number</span>
                    <input className={input} inputMode="numeric" placeholder="03001234567" value={wallet} onChange={(e) => setWallet(digits(e.target.value).slice(0, 11))} />
                  </label>
                )}
                {method === 'cash' && (
                  <p className="flex items-center gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                    <Store size={20} /> Pay {money(subtotal)} in cash when you collect your order.
                  </p>
                )}
              </motion.div>
            </AnimatePresence>

            <p className="mt-6 flex items-center gap-2 text-xs text-gray-500">
              <ShieldCheck size={15} /> Demo payment gateway for the semester project: no real money is taken.
            </p>

            <AnimatePresence>
              {error && (
                <motion.p role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-4 rounded-xl bg-red-50 p-4 text-sm font-medium text-red-600">
                  {error}
                </motion.p>
              )}
            </AnimatePresence>
          </section>

          <aside className="h-fit rounded-2xl bg-white p-6 shadow-sm lg:sticky lg:top-24">
            <h2 className="text-xl font-bold text-gray-900">Order Summary</h2>
            <ul className="mt-5 space-y-3 text-sm">
              {items.map((item) => (
                <li key={item.reservationId} className="flex justify-between gap-3 text-gray-600">
                  <span>{item.quantity} × {item.product.name}</span>
                  <span className="font-semibold text-gray-800">{money(item.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-5 space-y-3 border-t border-gray-100 pt-5 text-sm">
              <div className="flex justify-between text-green-700">
                <span>You save</span>
                <span>{money(savings)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold text-gray-900">
                <span>Total</span>
                <span>{money(subtotal)}</span>
              </div>
            </div>
            <button type="submit" disabled={submitting} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-green-800 px-5 py-4 font-bold text-white transition hover:bg-green-900 disabled:opacity-60">
              {submitting ? <><LoaderCircle className="animate-spin" size={19} /> Processing...</> : method === 'cash' ? 'Place Order' : `Pay ${money(subtotal)}`}
            </button>
          </aside>
        </form>
      </div>
    </main>
  );
}

export default Checkout;
