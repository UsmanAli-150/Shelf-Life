import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Gift, X, PartyPopper } from 'lucide-react';

import SmartImage from '../../../shared/ui/SmartImage';
import { money } from '../../../shared/lib/format';

const CONFETTI = ['var(--color-lime-500)', 'var(--color-green-500)', 'var(--color-amber-400)', 'var(--color-orange-500)', 'var(--color-green-300)'];

/** The reveal: the box shakes, the lid pops off, the items fly out one by one. */
export default function Reveal({ result, onClose }) {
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
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] flex items-center justify-center bg-green-950/80 p-4 backdrop-blur-sm">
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
