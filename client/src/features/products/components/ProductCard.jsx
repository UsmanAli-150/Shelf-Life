import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Store } from 'lucide-react';

import CountdownTimer from '../../../shared/ui/CountdownTimer';
import ReserveButton from '../../cart/components/ReserveButton';
import SmartImage from '../../../shared/ui/SmartImage';
import { money } from '../../../shared/lib/format';

function ProductCard({ product, index = 0 }) {
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.35, delay: Math.min(index, 8) * 0.05 }}
      whileHover={{ y: -6 }}
      className="group overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-shadow hover:shadow-xl"
    >
      <Link to={`/product/${product.id}`} className="relative block h-56 overflow-hidden" aria-label={`View ${product.name}`}>
        <SmartImage src={product.imageUrl} alt={product.name} className="h-full w-full transition duration-500 group-hover:scale-110" />

        <span className="absolute left-4 top-4 rounded-full bg-green-800 px-3 py-1.5 text-xs font-bold text-white shadow">
          {product.discountPercent}% OFF
        </span>

        {product.quantity <= 3 && (
          <span className="absolute right-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-red-600 shadow">
            Only {product.quantity} left
          </span>
        )}

        <div className="absolute bottom-4 left-4">
          <CountdownTimer expiresAt={product.expiresAt} />
        </div>
      </Link>

      <div className="p-5">
        <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
          <Store size={13} /> {product.store?.name} · {product.store?.area}
        </p>

        <Link to={`/product/${product.id}`} className="mt-2 block text-lg font-bold text-gray-900 hover:text-green-800">
          {product.name}
        </Link>

        <div className="mt-4 flex items-center justify-between gap-3">
          <div>
            <span className="text-xl font-bold text-green-800">{money(product.currentPrice)}</span>
            <span className="ml-2 text-sm text-gray-400 line-through">{money(product.originalPrice)}</span>
          </div>
          <ReserveButton product={product} compact />
        </div>
      </div>
    </motion.article>
  );
}

export default ProductCard;
