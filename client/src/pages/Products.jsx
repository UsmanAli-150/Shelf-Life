import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, SlidersHorizontal, ArrowDownUp, SearchX, RefreshCw, LayoutGrid, Table2, X } from 'lucide-react';

import ProductCard from '../components/products/ProductCard';
import ProductTable from '../components/products/ProductTable';
import { ProductCardSkeleton } from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import { fetchProducts, fetchCategories, selectProducts, selectCategories, selectProductsStatus } from '../features/products/productsSlice';
import { categoryEmoji } from '../lib/format';

const SORTS = [
  { value: 'ending', label: 'Ending soon' },
  { value: 'discount', label: 'Biggest discount' },
  { value: 'price', label: 'Lowest price' },
];

// Maira: product list page. Search, category and sort are sent to the API.
// Shown as cards or as a TanStack table.
function Products() {
  const dispatch = useDispatch();
  const products = useSelector(selectProducts);
  const categories = useSelector(selectCategories);
  const status = useSelector(selectProductsStatus);
  const error = useSelector((state) => state.products.error);

  const [params, setParams] = useSearchParams();
  const category = params.get('category') || 'all';
  const sort = params.get('sort') || 'ending';
  const view = params.get('view') === 'table' ? 'table' : 'cards';
  const [search, setSearch] = useState(params.get('search') || '');
  const [debounced, setDebounced] = useState(search);

  // useRef (Week 7): press "/" anywhere to jump to the search box
  const searchRef = useRef(null);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const clearSearch = () => {
    setSearch('');
    searchRef.current?.focus();
  };

  // wait until the user stops typing before asking the server
  useEffect(() => {
    const id = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(id);
  }, [search]);

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchProducts({ search: debounced, category, sort }));
  }, [dispatch, debounced, category, sort]);

  const setParam = (key, value, fallback) => {
    const next = new URLSearchParams(params);
    if (value === fallback) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const loading = status === 'idle' || (status === 'loading' && products.length === 0);

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-12">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10">
          <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-green-700">Fresh Finds, Better Prices</p>
          <h1 className="text-4xl font-bold text-gray-900">Explore Food Deals</h1>
          <p className="mt-3 text-gray-600">Prices drop automatically as each item gets closer to its expiry time.</p>
        </div>

        <div className="mb-6 flex flex-col gap-4 lg:flex-row">
          <label className="flex flex-1 items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 focus-within:border-green-600">
            <Search size={20} className="text-gray-400" />
            <input
              ref={searchRef}
              type="text"
              placeholder="Search food or stores...  (press / )"
              aria-label="Search food or stores"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-transparent text-sm outline-none"
            />
            {search && (
              <button type="button" aria-label="Clear search" onClick={clearSearch} className="text-gray-400 hover:text-gray-700">
                <X size={18} />
              </button>
            )}
          </label>

          <label className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3">
            <SlidersHorizontal size={18} className="text-green-800" />
            <select aria-label="Category" value={category} onChange={(e) => setParam('category', e.target.value, 'all')} className="bg-transparent text-sm outline-none">
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3">
            <ArrowDownUp size={18} className="text-green-800" />
            <select aria-label="Sort by" value={sort} onChange={(e) => setParam('sort', e.target.value, 'ending')} className="bg-transparent text-sm outline-none">
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* quick category chips */}
        <div className="mb-8 flex flex-wrap gap-2">
          {[{ slug: 'all', name: 'All' }, ...categories].map((c) => {
            const active = category === c.slug;
            return (
              <button
                key={c.slug}
                type="button"
                onClick={() => setParam('category', c.slug, 'all')}
                className={`relative rounded-full px-4 py-2 text-sm font-semibold transition ${active ? 'text-white' : 'bg-white text-gray-600 hover:text-green-800'}`}
              >
                {active && <motion.span layoutId="chip" className="absolute inset-0 rounded-full bg-green-800" transition={{ type: 'spring', stiffness: 400, damping: 30 }} />}
                <span className="relative">
                  {categoryEmoji[c.slug] || '✨'} {c.name}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mb-5 flex items-center justify-between gap-4">
          <p className="text-sm text-gray-500" aria-live="polite">
            {!loading && status !== 'failed' && (
              <>
                Showing <strong className="text-gray-800">{products.length}</strong> deal{products.length === 1 ? '' : 's'}
              </>
            )}
          </p>
          <div className="flex rounded-xl bg-white p-1 shadow-sm" role="group" aria-label="View">
            {[
              ['cards', 'Cards', LayoutGrid],
              ['table', 'Table', Table2],
            ].map(([key, text, Icon]) => (
              <button
                key={key}
                type="button"
                aria-pressed={view === key}
                onClick={() => setParam('view', key, 'cards')}
                className={`relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold ${view === key ? 'text-white' : 'text-gray-600'}`}
              >
                {view === key && <motion.span layoutId="view-pill" className="absolute inset-0 rounded-lg bg-green-800" />}
                <Icon size={16} className="relative" />
                <span className="relative">{text}</span>
              </button>
            ))}
          </div>
        </div>

        {status === 'failed' ? (
          <EmptyState
            icon={RefreshCw}
            title="Could not load deals"
            text={error}
            action={
              <button type="button" onClick={() => dispatch(fetchProducts({ search: debounced, category, sort }))} className="rounded-xl bg-green-800 px-6 py-3 font-semibold text-white">
                Try again
              </button>
            }
          />
        ) : loading ? (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : products.length === 0 ? (
          <EmptyState icon={SearchX} title="No deals found" text="Try a different search or category." />
        ) : view === 'table' ? (
          <ProductTable products={products} />
        ) : (
          <motion.div layout className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {products.map((product, i) => (
                <ProductCard key={product.id} product={product} index={i} />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </main>
  );
}

export default Products;
