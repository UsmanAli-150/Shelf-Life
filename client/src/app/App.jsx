import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { lazy, Suspense, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence } from 'framer-motion';

import Navbar from './layout/Navbar';
import Footer from './layout/Footer';
import PageTransition from '../shared/ui/PageTransition';
import ErrorBoundary from '../shared/ui/ErrorBoundary';

import Home from '../features/home/pages/Home';
import Products from '../features/products/pages/Products';
import ProductDetails from '../features/products/pages/ProductDetails';
import Login from '../features/auth/pages/Login';
import Register from '../features/auth/pages/Register';
import Cart from '../features/cart/pages/Cart';
import Checkout from '../features/cart/pages/Checkout';
import Orders from '../features/orders/pages/Orders';
import MysteryBoxes from '../features/mystery-boxes/pages/MysteryBoxes';
import NotFound from '../features/home/pages/NotFound';

import ProtectedRoute from './ProtectedRoute';
import { restoreSession } from '../features/auth/authSlice';
import { fetchCart } from '../features/cart/cartSlice';

const About = lazy(() => import('../features/home/pages/About'));
const OwnerLayout = lazy(() => import('../features/owner/layouts/OwnerLayout'));

const OWNER_PAGES = ['/dashboard', '/inventory', '/mystery-boxes', '/analytics'];

const page = (element) => <PageTransition>{element}</PageTransition>;

function App() {
  const location = useLocation();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

  // Am I still logged in from last time?
  useEffect(() => {
    dispatch(restoreSession());
  }, [dispatch]);

  // Customers: load the cart from the server whenever someone logs in
  useEffect(() => {
    if (user?.role === 'customer') dispatch(fetchCart());
  }, [dispatch, user?.id, user?.role]);

  // Scroll to the top on every page change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  const isOwnerPage = OWNER_PAGES.includes(location.pathname);
  const ownerPage = (
    <ProtectedRoute role="storeOwner">
      <OwnerLayout />
    </ProtectedRoute>
  );

  return (
    <>
      {!isOwnerPage && <Navbar />}

      <ErrorBoundary resetKey={location.pathname}>
      <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-green-800">Loading page...</div>}>
        <AnimatePresence mode="wait">
          <Routes location={location} key={isOwnerPage ? 'owner' : location.pathname}>
            <Route path="/" element={page(<Home />)} />
            <Route path="/products" element={page(<Products />)} />
            {/* old address from the first version */}
            <Route path="/deals" element={<Navigate to={`/products${location.search}`} replace />} />
            <Route path="/product/:id" element={page(<ProductDetails />)} />
            <Route path="/boxes" element={page(<MysteryBoxes />)} />
            <Route path="/about" element={page(<About />)} />
            <Route path="/login" element={page(<Login />)} />
            <Route path="/register" element={page(<Register />)} />

            <Route path="/cart" element={page(<ProtectedRoute><Cart /></ProtectedRoute>)} />
            <Route path="/checkout" element={page(<ProtectedRoute><Checkout /></ProtectedRoute>)} />
            <Route path="/orders" element={page(<ProtectedRoute><Orders /></ProtectedRoute>)} />

            {OWNER_PAGES.map((path) => (
              <Route key={path} path={path} element={ownerPage} />
            ))}

            <Route path="*" element={page(<NotFound />)} />
          </Routes>
        </AnimatePresence>
      </Suspense>
      </ErrorBoundary>

      {!isOwnerPage && <Footer />}
    </>
  );
}

export default App;
