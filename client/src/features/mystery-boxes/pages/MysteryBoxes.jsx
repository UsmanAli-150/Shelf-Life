import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { Gift, Sparkles, Store, Scale, LoaderCircle } from 'lucide-react';

import { fetchMysteryBoxes, buyMysteryBox } from '../boxService';
import { orderAdded } from '../../orders/ordersSlice';
import Reveal from '../components/Reveal';
import EmptyState from '../../../shared/ui/EmptyState';
import CountdownTimer from '../../../shared/ui/CountdownTimer';
import { Skeleton } from '../../../shared/ui/Skeleton';
import { useToast } from '../../../shared/ui/Toaster';
import { money, kg, paymentLabels } from '../../../shared/lib/format';

// Ibtisaam: customers browse Mystery Boxes (contents hidden until bought)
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
      <section className="bg-gradient-to-r from-green-900 to-green-800 px-6 py-16 text-white">
        <div className="mx-auto max-w-7xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-lime-200">
            <Sparkles size={16} /> Surprise inside
          </span>
          <h1 className="mt-5 text-4xl font-extrabold md:text-5xl">Mystery Boxes</h1>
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
                  {box.expiresAt && (
                    <p className="mt-3 flex items-center gap-2 text-xs text-gray-500">
                      Time left to buy <CountdownTimer expiresAt={box.expiresAt} />
                    </p>
                  )}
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
