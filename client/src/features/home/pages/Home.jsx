import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Leaf, ShoppingBag, ShieldCheck, Store, Recycle, Gift, Sparkles, TrendingDown, Clock3 } from 'lucide-react';

import ProductCard from '../../products/components/ProductCard';
import { ProductCardSkeleton } from '../../../shared/ui/Skeleton';
import { fetchProducts, fetchCategories } from '../../products/productService';
import { fetchMysteryBoxes } from '../../mystery-boxes/boxService';
import { categoryEmoji } from '../../../shared/lib/format';

const categoryColors = ['bg-orange-50', 'bg-pink-50', 'bg-red-50', 'bg-amber-50'];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.5, delay: i * 0.1 } }),
};

function Home() {
  const [deals, setDeals] = useState(null);
  const [categories, setCategories] = useState([]);
  const [counts, setCounts] = useState({});
  const [boxCount, setBoxCount] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([fetchProducts({ sort: 'discount' }), fetchCategories(), fetchMysteryBoxes()])
      .then(([products, cats, boxes]) => {
        if (!active) return;
        setDeals(products);
        setCategories(cats);
        setCounts(products.reduce((acc, p) => ({ ...acc, [p.category.slug]: (acc[p.category.slug] || 0) + 1 }), {}));
        setBoxCount(boxes.length);
      })
      .catch(() => active && setDeals([]));
    return () => {
      active = false;
    };
  }, []);

  const liveCount = deals?.length ?? 0;
  const bestDiscount = deals?.length ? Math.max(...deals.map((d) => d.discountPercent)) : 70;

  return (
    <main className="overflow-hidden bg-gray-50">
      <div className="bg-green-900 px-4 py-2 text-center text-sm text-white">
        <Leaf className="mr-2 inline" size={15} />
        Save food, save money, make a difference!
      </div>

      {/* Hero Section */}
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 md:grid-cols-2 md:py-24">
        <motion.div initial="hidden" animate="show">
          <motion.span variants={fadeUp} custom={0} className="inline-flex items-center gap-2 rounded-full bg-green-100 px-4 py-2 text-sm font-semibold text-green-800">
            <Leaf size={16} />
            Good Food Deserves Another Chance
          </motion.span>

          <motion.h1 variants={fadeUp} custom={1} className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-green-900 sm:text-5xl lg:text-6xl">
            Save Good Food.
            <span className="block bg-gradient-to-r from-green-600 to-lime-500 bg-clip-text text-transparent">Save More Money.</span>
          </motion.h1>

          <motion.p variants={fadeUp} custom={2} className="mt-6 max-w-lg text-base leading-8 text-gray-600">
            Local bakeries, cafés and grocers list food that is close to its expiry time. The closer it gets,
            the cheaper it becomes. Reserve it for 15 minutes, pay, and collect it on your way home.
          </motion.p>

          <motion.div variants={fadeUp} custom={3} className="mt-8 flex flex-wrap gap-4">
            <Link to="/products" className="group inline-flex items-center gap-2 rounded-xl bg-green-800 px-7 py-4 font-semibold text-white shadow-lg shadow-green-900/20 transition hover:bg-green-900">
              Explore Deals
              <ArrowRight size={19} className="transition group-hover:translate-x-1" />
            </Link>
            <Link to="/boxes" className="rounded-xl border border-green-800 px-7 py-4 font-semibold text-green-900 transition hover:bg-green-50">
              Mystery Boxes
            </Link>
          </motion.div>

          <motion.div variants={fadeUp} custom={4} className="mt-10 flex flex-wrap gap-8">
            <div>
              <p className="text-2xl font-bold text-green-900">{liveCount}</p>
              <p className="text-sm text-gray-500">Deals live right now</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-green-900">Up to {bestDiscount}%</p>
              <p className="text-sm text-gray-500">Off the full price</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-green-900">15 min</p>
              <p className="text-sm text-gray-500">Your food is held for you</p>
            </div>
          </motion.div>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7 }} className="relative">
          <img src="/images/pastries.jpg" alt="Fresh pastries at a local bakery" className="h-[420px] w-full rounded-3xl object-cover shadow-xl md:h-[500px]" />

          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
            className="absolute -bottom-6 left-4 rounded-2xl bg-white p-5 shadow-xl sm:left-[-25px]"
          >
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-green-100 p-3 text-green-800">
                <ShoppingBag size={25} />
              </div>
              <div>
                <p className="font-bold text-gray-900">Amazing Deals</p>
                <p className="text-sm text-gray-500">More value, less waste</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
            className="absolute -right-2 top-8 hidden rounded-2xl bg-white px-4 py-3 shadow-xl sm:block"
          >
            <p className="flex items-center gap-2 text-sm font-bold text-green-800">
              <TrendingDown size={18} /> Prices drop every few hours
            </p>
          </motion.div>
        </motion.div>
      </section>

      {/* Mystery Box Marketplace Promotion */}
      <section className="px-6 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-gradient-to-r from-green-900 to-green-800 px-7 py-12 text-white shadow-xl md:px-14 md:py-16"
        >
          <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full border-[35px] border-white/5" />
          <div className="pointer-events-none absolute -bottom-32 right-1/4 h-64 w-64 rounded-full bg-lime-300/10 blur-3xl" />

          <div className="relative grid items-center gap-10 md:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-lime-200/30 bg-white/10 px-4 py-2 text-sm font-semibold text-lime-200">
                <Sparkles size={16} />
                A Different Kind of Food Shopping
              </span>

              <h2 className="mt-6 text-3xl font-extrabold leading-tight md:text-5xl">
                Mystery Boxes.
                <span className="block text-lime-300">Unexpected Delights.</span>
              </h2>

              <p className="mt-5 max-w-lg leading-8 text-green-100">
                One fixed price. A surprise collection of food worth much more. Discover what local stores have packed for you
                and rescue delicious food along the way.
              </p>

              <Link to="/boxes" className="mt-8 inline-flex items-center gap-3 rounded-xl bg-lime-300 px-7 py-4 font-bold text-green-950 shadow-lg transition hover:-translate-y-1 hover:bg-lime-200">
                Explore Mystery Boxes ({boxCount})
                <ArrowRight size={20} />
              </Link>

              <p className="mt-4 text-xs text-green-100/80">You won't know what's inside until you reveal it!</p>
            </div>

            <div className="relative flex items-center justify-center py-6">
              <div className="absolute h-64 w-64 rounded-full bg-lime-300/10 blur-2xl" />
              <motion.div
                animate={{ rotate: [3, -2, 3] }}
                transition={{ repeat: Infinity, duration: 6, ease: 'easeInOut' }}
                className="relative flex h-64 w-64 items-center justify-center rounded-[2.5rem] border border-white/20 bg-white/10 shadow-2xl backdrop-blur-sm md:h-72 md:w-72"
              >
                <motion.div
                  animate={{ y: [0, -8, 0] }}
                  transition={{ repeat: Infinity, duration: 2.5, ease: 'easeInOut' }}
                  className="flex h-44 w-44 items-center justify-center rounded-3xl border border-green-100/40 bg-gradient-to-br from-lime-200 to-green-300 shadow-xl md:h-52 md:w-52"
                >
                  <Gift size={105} strokeWidth={1.3} className="text-green-900" />
                </motion.div>
                <div className="absolute -right-5 top-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-green-800 shadow-xl">
                  <Sparkles size={27} />
                </div>
                <div className="absolute -bottom-4 -left-5 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-green-900 shadow-xl">SURPRISE INSIDE!</div>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-green-700">Explore Categories</p>
            <h2 className="mt-2 text-3xl font-bold text-green-900">Shop by Category</h2>
          </div>
          <Link to="/products" className="hidden items-center gap-2 font-semibold text-green-800 sm:flex">
            View all <ArrowRight size={18} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {categories.map((category, i) => (
            <motion.div key={category.id} variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} custom={i} whileHover={{ y: -6 }}>
              <Link to={`/products?category=${category.slug}`} className={`${categoryColors[i % 4]} flex flex-col items-center rounded-2xl p-7 transition hover:shadow-md`}>
                <span className="text-4xl">{categoryEmoji[category.slug] || '🍽️'}</span>
                <h3 className="mt-4 font-bold text-gray-800">{category.name}</h3>
                <span className="mt-2 text-sm text-green-800">{counts[category.slug] || 0} deals live</span>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Featured Deals */}
      <section className="bg-green-50 py-16">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-10 flex items-end justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-green-700">Limited Time Offers</p>
              <h2 className="mt-2 text-3xl font-bold text-green-900">Today's Best Deals</h2>
              <p className="mt-2 flex items-center gap-2 text-gray-600">
                <Clock3 size={16} /> The biggest discounts right now, before they are gone.
              </p>
            </div>
            <Link to="/products" className="hidden items-center gap-2 font-semibold text-green-800 sm:flex">
              See all deals <ArrowRight size={18} />
            </Link>
          </div>

          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {deals === null
              ? [0, 1, 2].map((i) => <ProductCardSkeleton key={i} />)
              : deals.slice(0, 3).map((product, i) => <ProductCard key={product.id} product={product} index={i} />)}
          </div>
          {deals?.length === 0 && <p className="text-center text-gray-500">No deals are live right now. Check back this evening!</p>}
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="mb-12 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-green-700">Simple and Smart</p>
          <h2 className="mt-2 text-3xl font-bold text-green-900">How ShelfLife Works</h2>
          <p className="mt-3 text-gray-600">Three easy steps to smarter and more sustainable shopping.</p>
        </div>

        <div className="grid gap-10 md:grid-cols-3">
          {[
            { icon: <Store size={30} />, title: 'Discover Deals', description: 'Explore discounted food from stores near you. Prices fall as the expiry time gets closer.' },
            { icon: <ShoppingBag size={30} />, title: 'Reserve & Pay', description: 'Reserve it and the store holds it for 15 minutes while you check out.' },
            { icon: <Recycle size={30} />, title: 'Rescue Food', description: 'Show your 4-digit pickup code at the counter and enjoy your food.' },
          ].map((item, index) => (
            <motion.div key={item.title} variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} custom={index} className="text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-green-100 text-green-800">{item.icon}</div>
              <p className="mt-4 text-sm font-bold text-green-700">STEP 0{index + 1}</p>
              <h3 className="mt-2 text-xl font-bold text-gray-900">{item.title}</h3>
              <p className="mx-auto mt-3 max-w-xs leading-7 text-gray-600">{item.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Sustainability Banner */}
      <section className="px-6 pb-20">
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="mx-auto max-w-7xl overflow-hidden rounded-3xl bg-green-900 px-7 py-14 text-center text-white md:px-16"
        >
          <ShieldCheck className="mx-auto mb-5 text-green-300" size={42} />
          <h2 className="text-3xl font-bold md:text-4xl">Every Meal Saved Makes a Difference</h2>
          <p className="mx-auto mt-5 max-w-2xl leading-7 text-green-100">
            Join the movement towards a sustainable future. Discover great food, enjoy amazing savings and help local businesses
            reduce food waste.
          </p>
          <Link to="/products" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-4 font-bold text-green-900 transition hover:bg-green-100">
            Start Rescuing Food
            <ArrowRight size={19} />
          </Link>
        </motion.div>
      </section>
    </main>
  );
}

export default Home;
