import { useCallback, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { LoaderCircle } from 'lucide-react';

import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';

import Overview from '../pages/Overview';
import Inventory from '../pages/Inventory';
import MysteryBoxes from '../pages/MysteryBoxes';
import Analytics from '../pages/Analytics';

import { fetchOwnerProducts, fetchOwnerBoxes, fetchOwnerAnalytics, fetchOwnerOrders } from '../../services/ownerService';
import { fetchCategories } from '../../services/productService';
import '../styles/owner.css';

const titles = {
  '/dashboard': 'Overview',
  '/inventory': 'Inventory',
  '/mystery-boxes': 'Mystery Boxes',
  '/analytics': 'Impact Analytics',
};

// Tahir: the protected Store Owner portal. Everything is loaded from the API
// and limited (on the server) to this owner's own store.
export default function OwnerLayout() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const [data, setData] = useState({ products: [], boxes: [], analytics: null, orders: [], categories: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      const [products, boxes, analyticsResponse, orders, categories] = await Promise.all([
        fetchOwnerProducts(),
        fetchOwnerBoxes(),
        fetchOwnerAnalytics(),
        fetchOwnerOrders(),
        fetchCategories(),
      ]);
      setData({ products, boxes, analytics: analyticsResponse.analytics, orders, categories });
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // first load from the API (refresh only sets state after the request finishes)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  function renderPage() {
    const shared = { ...data, refresh };
    switch (location.pathname) {
      case '/dashboard':
        return <Overview {...shared} />;
      case '/inventory':
        return <Inventory {...shared} />;
      case '/mystery-boxes':
        return <MysteryBoxes {...shared} />;
      case '/analytics':
        return <Analytics {...shared} />;
      default:
        return <Navigate to="/dashboard" replace />;
    }
  }

  return (
    <div className="owner-app">
      <Sidebar mobileOpen={mobileOpen} closeSidebar={() => setMobileOpen(false)} />

      <main className="owner-main">
        <Topbar title={titles[location.pathname] || 'Dashboard'} openSidebar={() => setMobileOpen(true)} />

        <div className="owner-content">
          {error && (
            <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-600">
              {error}{' '}
              <button type="button" className="font-bold underline" onClick={refresh}>
                Try again
              </button>
            </p>
          )}

          {loading ? (
            <div className="flex min-h-[50vh] items-center justify-center text-green-800">
              <LoaderCircle className="animate-spin" size={34} />
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div key={location.pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
                {renderPage()}
              </motion.div>
            </AnimatePresence>
          )}

          <footer className="owner-footer">© 2026 ShelfLife. Save Food, Save Money.</footer>
        </div>
      </main>
    </div>
  );
}
