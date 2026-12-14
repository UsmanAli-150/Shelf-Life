import { useOptimistic, useTransition } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, CheckCircle2, LoaderCircle } from 'lucide-react';

import { reserveProduct, selectIsProductReserving, selectIsProductReserved, selectReservationError } from '../cartSlice';
import { useToast } from '../../../shared/ui/Toaster';

/**
 * Ibtisaam: the "Reserve" button. React 19's useOptimistic shows
 * "Reserved" straight away while the server holds the stock in the background.
 * If the server says no, the button goes back and shows the reason.
 */
function ReserveButton({ product, quantity = 1, compact = false }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const user = useSelector((state) => state.auth.user);
  const isReserving = useSelector((state) => selectIsProductReserving(state, product.id));
  const isReserved = useSelector((state) => selectIsProductReserved(state, product.id));
  const error = useSelector((state) => selectReservationError(state, product.id));

  const currentStatus = isReserved ? 'reserved' : isReserving ? 'pending' : 'idle';
  const [optimisticStatus, setOptimisticStatus] = useOptimistic(currentStatus, (_, next) => next);
  const [isPending, startTransition] = useTransition();

  const soldOut = product.quantity <= 0 || product.isExpired;

  const handleReserve = () => {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(location.pathname)}`);
      return;
    }
    if (user.role !== 'customer') {
      toast('Store owner accounts cannot reserve food. Log in as a customer.', 'error');
      return;
    }
    startTransition(async () => {
      setOptimisticStatus('reserved'); // show success immediately
      try {
        await dispatch(reserveProduct({ product, quantity })).unwrap();
        toast(`${product.name} is held for you (up to 15 minutes).`);
      } catch (message) {
        toast(String(message), 'error');
      }
    });
  };

  const reserved = optimisticStatus === 'reserved';
  const loading = !reserved && (isPending || isReserving);

  const base = compact
    ? 'flex h-10 items-center justify-center gap-1.5 rounded-xl px-3.5 text-sm font-bold'
    : 'flex w-full items-center justify-center gap-2 rounded-xl px-6 py-4 font-bold';

  return (
    <div className={compact ? '' : 'mt-7'}>
      <motion.button
        type="button"
        whileTap={{ scale: 0.95 }}
        onClick={reserved ? () => navigate('/cart') : handleReserve}
        disabled={loading || (soldOut && !reserved)}
        aria-label={reserved ? `${product.name} reserved, go to cart` : `Reserve ${product.name}`}
        className={`${base} text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${reserved ? 'bg-green-600 hover:bg-green-700' : 'bg-green-800 hover:bg-green-900'}`}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={reserved ? 'done' : loading ? 'loading' : 'idle'}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="flex items-center gap-2"
          >
            {reserved ? (
              <>
                <CheckCircle2 size={compact ? 16 : 20} /> {compact ? 'In cart' : 'Reserved Successfully'}
              </>
            ) : loading ? (
              <>
                <LoaderCircle size={compact ? 16 : 20} className="animate-spin" /> {compact ? '' : 'Reserving Your Deal...'}
              </>
            ) : soldOut ? (
              'Sold out'
            ) : (
              <>
                <ShoppingBag size={compact ? 16 : 20} /> {compact ? 'Reserve' : 'Reserve This Deal'}
              </>
            )}
          </motion.span>
        </AnimatePresence>
      </motion.button>

      {!compact && (
        <>
          {error && !reserved && (
            <p role="alert" className="mt-3 text-center text-sm font-medium text-red-600">
              {error}
            </p>
          )}
          <p className="mt-3 text-center text-xs text-gray-500">
            {reserved ? 'Your food deal is reserved (for up to 15 minutes). Tap to open your cart.' : 'Limited stock. A reservation holds the food for up to 15 minutes.'}
          </p>
        </>
      )}
    </div>
  );
}

export default ReserveButton;
