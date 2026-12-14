import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { ArrowLeft, Store, MapPin, Scale, Package, TrendingDown, SearchX } from 'lucide-react';

import ReserveButton from '../../cart/components/ReserveButton';
import CountdownTimer from '../../../shared/ui/CountdownTimer';
import SmartImage from '../../../shared/ui/SmartImage';
import { Skeleton } from '../../../shared/ui/Skeleton';
import EmptyState from '../../../shared/ui/EmptyState';
import { fetchProduct } from '../productService';
import { money, PRICE_TIERS } from '../../../shared/lib/format';
import { increment, decrement, reset, selectCount } from '../../counter/counterSlice';

// key={id} gives every product a fresh page state
function ProductDetails() {
  const { id } = useParams();
  return <ProductPage key={id} id={id} />;
}

function ProductPage({ id }) {
  const [product, setProduct] = useState(undefined); // undefined = loading, null = not found
  const [loadedAt, setLoadedAt] = useState(0);
  const dispatch = useDispatch();
  const quantity = useSelector(selectCount); // counterSlice

  useEffect(() => {
    let active = true;
    fetchProduct(id)
      .then((p) => {
        if (!active) return;
        setProduct(p);
        setLoadedAt(Date.now());
        dispatch(reset(Math.min(5, p.quantity))); // at most 5 per customer
      })
      .catch(() => active && setProduct(null));
    return () => {
      active = false;
    };
  }, [id, dispatch]);

  if (product === undefined) {
    return (
      <main className="min-h-screen bg-gray-50 px-6 py-12">
        <div className="mx-auto grid max-w-6xl gap-10 rounded-2xl bg-white p-10 md:grid-cols-2">
          <Skeleton className="h-96" />
          <div className="space-y-4">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-24" />
          </div>
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="mx-auto min-h-[70vh] max-w-2xl px-6 py-20">
        <EmptyState
          icon={SearchX}
          title="Product not found"
          text="This deal may have sold out or expired."
          action={<Link to="/products" className="rounded-xl bg-green-800 px-6 py-3 font-semibold text-white">Back to Deals</Link>}
        />
      </main>
    );
  }

  const maxQty = Math.min(5, product.quantity);
  const hoursLeft = (Date.parse(product.expiresAt) - loadedAt) / 3_600_000;

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-12">
      <div className="mx-auto max-w-6xl">
        <Link to="/products" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-green-800 hover:text-green-900">
          <ArrowLeft size={18} />
          Back to Deals
        </Link>

        <div className="grid gap-10 rounded-2xl bg-white p-6 shadow-sm md:grid-cols-2 md:p-10">
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="relative">
            <SmartImage src={product.imageUrl} alt={product.name} className="h-80 w-full rounded-2xl md:h-full" />
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', delay: 0.2 }}
              className="absolute left-4 top-4 rounded-full bg-green-800 px-4 py-2 text-sm font-bold text-white"
            >
              {product.discountPercent}% OFF
            </motion.span>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="flex flex-col justify-center">
            <p className="text-sm font-semibold text-green-700">{product.category?.name}</p>
            <h1 className="mt-3 text-3xl font-bold text-gray-900">{product.name}</h1>

            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-600">
              <span className="flex items-center gap-1.5"><Store size={17} /> {product.store?.name}</span>
              <span className="flex items-center gap-1.5"><MapPin size={17} /> {product.store?.area}</span>
              <span className="flex items-center gap-1.5"><Scale size={17} /> {product.weightGrams} g</span>
              <span className="flex items-center gap-1.5"><Package size={17} /> {product.quantity} in stock</span>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <span className="text-3xl font-bold text-green-800">{money(product.currentPrice)}</span>
              <span className="text-lg text-gray-400 line-through">{money(product.originalPrice)}</span>
            </div>
            <p className="mt-2 text-sm font-semibold text-green-700">You save {money(product.originalPrice - product.currentPrice)} per item</p>

            <div className="mt-6">
              <CountdownTimer expiresAt={product.expiresAt} />
            </div>

            {product.description && <p className="mt-6 leading-7 text-gray-600">{product.description}</p>}

            {maxQty > 1 && (
              <div className="mt-6 flex items-center gap-4">
                <span className="text-sm font-semibold text-gray-700">Quantity</span>
                <div className="flex items-center rounded-xl border border-gray-200">
                  <button type="button" aria-label="Less" onClick={() => dispatch(decrement())} className="px-4 py-2 text-lg font-bold text-green-800">−</button>
                  <span className="w-8 text-center font-bold" data-testid="qty">{quantity}</span>
                  <button type="button" aria-label="More" onClick={() => dispatch(increment())} className="px-4 py-2 text-lg font-bold text-green-800">+</button>
                </div>
                <span className="text-sm text-gray-500">= {money(product.currentPrice * quantity)}</span>
              </div>
            )}

            <ReserveButton product={product} quantity={quantity} />
          </motion.div>
        </div>

        {/* Usman: how the price falls over time */}
        <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm md:p-10">
          <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900">
            <TrendingDown className="text-green-700" /> How this price drops
          </h2>
          <p className="mt-2 text-sm text-gray-500">The discount grows automatically as the expiry time gets closer. Prices are rounded down to the nearest Rs. 5.</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {PRICE_TIERS.map((tier, i) => {
              const active = hoursLeft > tier.minHours && hoursLeft <= tier.maxHours;
              const price = Math.max(5, Math.floor((product.originalPrice * (100 - tier.percent)) / 100 / 5) * 5);
              return (
                <motion.div
                  key={tier.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + i * 0.05 }}
                  className={`rounded-xl border p-4 text-center ${active ? 'border-green-700 bg-green-50 ring-2 ring-green-700/20' : 'border-gray-100'}`}
                >
                  <p className="text-xs text-gray-500">{tier.label}</p>
                  <p className={`mt-1 text-2xl font-bold ${active ? 'text-green-800' : 'text-gray-800'}`}>{tier.percent}%</p>
                  <p className="text-sm text-gray-600">{money(price)}</p>
                  {active && <p className="mt-1 text-xs font-bold text-green-700">NOW</p>}
                </motion.div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}

export default ProductDetails;
