import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { Gift, Sparkles, Store, Scale, X, LoaderCircle, PartyPopper } from 'lucide-react';

import { fetchMysteryBoxes, buyMysteryBox } from '../services/boxService';
import { orderAdded } from '../features/orders/ordersSlice';
import EmptyState from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import SmartImage from '../components/ui/SmartImage';
import { useToast } from '../components/ui/Toaster';
import { money, kg, paymentLabels } from '../lib/format';

const CONFETTI = ['#84cc16', '#22c55e', '#facc15', '#f97316', '#14b8a6'];

/** The reveal: the box shakes, the lid pops off, the items fly out one by one. */
function Reveal({ result, onClose }) {
  const [stage, setStage] = useState('shake'); // shake -> open
  // random confetti paths, picked once
  const [pieces] = useState(() =>
    Array.from({ length: 24 }, () => ({ x: (Math.random() - 0.5) * 520, y: -200 - Math.random() * 160, duration: 1.4 + Math.random() })),
  );

  useEffect(() => {
    const id = setTimeout(() => setStage('open'), 1300);
    return () => clearTimeout(id);
  }, []);

  const { order, items, box } = result;
  const saved = box.worth - box.price;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0d261a]/80 p-4 backdrop-blur-sm">
      <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-white p-8 text-center shadow-2xl">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 text-gray-400 hover:text-gray-700">
          <X size={22} />
        </button>

        {stage === 'shake' ? (
          <div className="py-10">
            <motion.div
              animate={{ rotate: [0, -8, 8, -10, 10, -6, 6, 0], scale: [1, 1.05, 1, 1.08, 1, 1.1, 1.15] }}
              transition={{ duration: 1.2 }}
              className="mx-auto flex h-40 w-40 items-center justify-center rounded-3xl bg-gradient-to-br from-lime-200 to-green-300 shadow-xl"
            >
              <Gift size={84} strokeWidth={1.4} className="text-green-900" />
            </motion.div>
            <p className="mt-6 font-semibold text-gray-500">Opening your box...</p>
          </div>
        ) : (
          <>
            {/* confetti */}
            {pieces.map((piece, i) => (
              <motion.span
                key={i}
                initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
                animate={{ x: piece.x, y: piece.y, opacity: 0, rotate: 360 }}
                transition={{ duration: piece.duration, ease: 'easeOut' }}
                className="pointer-events-none absolute left-1/2 top-1/3 h-2.5 w-2.5 rounded-sm"
                style={{ background: CONFETTI[i % CONFETTI.length] }}
              />
            ))}

            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 12 }} className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-lime-100 text-green-800">
              <PartyPopper size={32} />
            </motion.div>
            <h2 className="mt-4 text-2xl font-extrabold text-gray-900">Surprise! Here's what you got</h2>
            <p className="mt-1 text-sm text-gray-500">{box.title} · {box.store?.name}</p>

            <ul className="mt-6 space-y-2 text-left">
              {items.map((item, i) => (
                <motion.li
                  key={item.productId}
                  initial={{ opacity: 0, y: 30, scale: 0.8 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: 0.25 + i * 0.18, type: 'spring', stiffness: 220, damping: 18 }}
                  className="flex items-center gap-3 rounded-xl bg-gray-50 p-2.5"
                >
                  <SmartImage src={item.imageUrl} alt={item.name} className="h-12 w-12 rounded-lg" />
                  <span className="flex-1 text-sm font-semibold text-gray-800">{item.quantity} × {item.name}</span>
                  <span className="text-sm text-gray-500">{money(item.unitPrice * item.quantity)}</span>
                </motion.li>
              ))}
            </ul>

            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 + items.length * 0.18 }}>
              <p className="mt-5 rounded-xl bg-green-50 p-3 text-sm text-green-800">
                Worth <strong>{money(box.worth)}</strong>, you paid <strong>{money(box.price)}</strong>. You saved {money(saved)}!
              </p>
              <p className="mt-4 text-xs uppercase tracking-widest text-gray-500">Pickup code</p>
              <p className="text-3xl font-extrabold tracking-[0.3em] text-green-900" data-testid="box-pickup-code">{order.pickupCode}</p>
              <button type="button" onClick={onClose} className="mt-6 w-full rounded-xl bg-green-800 py-3 font-bold text-white hover:bg-green-900">
                Awesome!
              </button>
            </motion.div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}

// Ibtisaam: customers browse Mystery Rescue Boxes (contents hidden until bought)
function MysteryBoxes() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const user = useSelector((state) => state.auth.user);

  const [boxes, setBoxes] = useState(null);
  const [selected, setSelected] = useState(null);
  const [method, setMethod] = useState('jazzcash');
  const [buying, setBuying] = useState(false);
  const [result, setResult] = useState(null);

  const load = () =>
    fetchMysteryBoxes()
      .then(setBoxes)
      .catch(() => setBoxes([]));

  useEffect(() => {
    load();
  }, []);

  const choose = (box) => {
    if (!user) return navigate('/login?next=/boxes');
    if (user.role !== 'customer') return toast('Log in as a customer to buy a box.', 'error');
    setSelected(box);
  };

  const handleBuy = async () => {
    setBuying(true);
    try {
      const data = await buyMysteryBox(selected.id, method);
      dispatch(orderAdded(data.order));
      setSelected(null);
      setResult(data);
    } catch (error) {
      toast(error.message, 'error');
      setSelected(null);
      load();
    } finally {
      setBuying(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50">
      <section className="bg-gradient-to-r from-[#153D2B] to-[#246143] px-6 py-16 text-white">
        <div className="mx-auto max-w-7xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-lime-200">
            <Sparkles size={16} /> Surprise inside
          </span>
          <h1 className="mt-5 text-4xl font-extrabold md:text-5xl">Mystery Rescue Boxes</h1>
          <p className="mt-4 max-w-2xl leading-7 text-green-100">
            Stores pack a few items that are close to expiry into a box and sell it for a fixed low price. You see what it's worth, but
            not what's inside, until you open it!
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-6 py-12">
        {boxes === null ? (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-80 rounded-3xl" />)}
          </div>
        ) : boxes.length === 0 ? (
          <EmptyState icon={Gift} title="No boxes right now" text="Stores add new boxes through the day. Check back soon!" />
        ) : (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {boxes.map((box, i) => (
              <motion.article
                key={box.id}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                whileHover={{ y: -8 }}
                className="group overflow-hidden rounded-3xl bg-white shadow-sm transition-shadow hover:shadow-xl"
              >
                <div className="relative flex h-48 items-center justify-center bg-gradient-to-br from-lime-100 via-green-100 to-emerald-200">
                  <motion.div whileHover={{ rotate: [0, -6, 6, -4, 0] }} transition={{ duration: 0.5 }}>
                    <Gift size={88} strokeWidth={1.3} className="text-green-800 transition group-hover:scale-110" />
                  </motion.div>
                  <span className="absolute right-4 top-4 rounded-full bg-white px-3 py-1 text-xs font-bold text-green-800 shadow">
                    {Math.round((1 - box.price / box.worth) * 100)}% OFF
                  </span>
                  <span className="absolute left-4 top-4 rounded-full bg-green-900/80 px-3 py-1 text-xs font-bold text-white">{box.itemCount} items</span>
                </div>
                <div className="p-6">
                  <h2 className="text-xl font-bold text-gray-900">{box.title}</h2>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500">
                    <span className="flex items-center gap-1.5"><Store size={15} /> {box.store?.name}</span>
                    <span className="flex items-center gap-1.5"><Scale size={15} /> {kg(box.weightGrams)}</span>
                  </div>
                  <div className="mt-5 flex items-end justify-between">
                    <div>
                      <p className="text-xs text-gray-500">Worth {money(box.worth)}</p>
                      <p className="text-2xl font-extrabold text-green-800">{money(box.price)}</p>
                    </div>
                    <motion.button whileTap={{ scale: 0.95 }} type="button" onClick={() => choose(box)} className="rounded-xl bg-green-800 px-5 py-3 text-sm font-bold text-white hover:bg-green-900">
                      Buy box
                    </motion.button>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>

      {/* choose how to pay */}
      <AnimatePresence>
        {selected && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4" onClick={() => !buying && setSelected(null)}>
            <motion.div initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92, y: 20 }} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Buy mystery box" className="w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl">
              <h2 className="text-xl font-bold text-gray-900">Buy “{selected.title}”</h2>
              <p className="mt-1 text-sm text-gray-500">{money(selected.price)} · worth {money(selected.worth)}</p>
              <p className="mt-5 text-sm font-semibold text-gray-700">How do you want to pay? (demo)</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {Object.entries(paymentLabels).map(([id, label]) => (
                  <button key={id} type="button" onClick={() => setMethod(id)} className={`rounded-xl border-2 px-3 py-3 text-sm font-semibold transition ${method === id ? 'border-green-700 bg-green-50 text-green-900' : 'border-gray-100 text-gray-600'}`}>
                    {label}
                  </button>
                ))}
              </div>
              <div className="mt-6 flex gap-3">
                <button type="button" onClick={() => setSelected(null)} disabled={buying} className="flex-1 rounded-xl border border-gray-200 py-3 font-semibold text-gray-600">Cancel</button>
                <button type="button" onClick={handleBuy} disabled={buying} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-800 py-3 font-bold text-white disabled:opacity-60">
                  {buying ? <LoaderCircle size={18} className="animate-spin" /> : <Gift size={18} />} Buy & reveal
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {result && (
          <Reveal
            result={result}
            onClose={() => {
              setResult(null);
              load();
            }}
          />
        )}
      </AnimatePresence>
    </main>
  );
}

export default MysteryBoxes;
