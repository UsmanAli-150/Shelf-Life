import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { Leaf, ShoppingBag, Menu, X, LogOut, LayoutDashboard, UserRound } from 'lucide-react';

import { selectCartItemCount } from '../../features/cart/cartSlice';
import { logout } from '../../features/auth/authSlice';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/products', label: 'Explore Deals' },
  { to: '/boxes', label: 'Mystery Boxes' },
  { to: '/about', label: 'About Us' },
];

function CartLink({ cartCount, onClick }) {
  return (
    <Link to="/cart" onClick={onClick} aria-label={`Cart, ${cartCount} items`} className="relative flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-green-800">
      <ShoppingBag size={20} />
      Cart
      <motion.span
        key={cartCount}
        initial={{ scale: 1.6 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 400, damping: 12 }}
        data-testid="cart-count"
        className={`rounded-full px-2 py-0.5 text-xs font-bold ${cartCount > 0 ? 'bg-green-800 text-white' : 'bg-green-100 text-green-800'}`}
      >
        {cartCount}
      </motion.span>
    </Link>
  );
}

function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const cartCount = useSelector(selectCartItemCount);
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const closeMenu = () => setIsMenuOpen(false);
  const isCustomer = user?.role === 'customer';
  const isOwner = user?.role === 'storeOwner';

  const navLinkClass = ({ isActive }) =>
    `relative text-sm font-medium transition ${isActive ? 'text-green-800' : 'text-gray-600 hover:text-green-800'}`;

  const handleLogout = () => {
    dispatch(logout());
    closeMenu();
    navigate('/');
  };


  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-100 bg-white/85 backdrop-blur-md">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link to="/" onClick={closeMenu} className="flex items-center gap-2">
          <motion.div whileHover={{ rotate: -12 }} className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-100">
            <Leaf className="text-green-800" size={24} />
          </motion.div>
          <span className="text-2xl font-bold tracking-tight text-green-900">ShelfLife</span>
        </Link>

        <div className="hidden items-center gap-7 md:flex">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={navLinkClass}>
              {({ isActive }) => (
                <>
                  {link.label}
                  {isActive && <motion.span layoutId="nav-underline" className="absolute -bottom-[22px] left-0 right-0 h-0.5 rounded-full bg-green-700" />}
                </>
              )}
            </NavLink>
          ))}
          {isCustomer && <NavLink to="/orders" className={navLinkClass}>My Orders</NavLink>}
        </div>

        <div className="hidden items-center gap-5 md:flex">
          {!isOwner && <CartLink cartCount={cartCount} />}

          {user ? (
            <>
              {isOwner && (
                <Link to="/dashboard" className="flex items-center gap-2 rounded-lg bg-green-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-900">
                  <LayoutDashboard size={17} /> Dashboard
                </Link>
              )}
              <span className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100 text-green-800">
                  <UserRound size={16} />
                </span>
                {user.name.split(' ')[0]}
              </span>
              <button type="button" onClick={handleLogout} className="flex items-center gap-1.5 text-sm font-semibold text-gray-500 hover:text-red-600">
                <LogOut size={16} /> Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm font-semibold text-gray-700 hover:text-green-800">Login</Link>
              <Link to="/register" className="rounded-lg bg-green-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-900">Sign Up</Link>
            </>
          )}
        </div>

        <button type="button" aria-label={isMenuOpen ? 'Close menu' : 'Open menu'} aria-expanded={isMenuOpen} onClick={() => setIsMenuOpen(!isMenuOpen)} className="text-green-900 md:hidden">
          {isMenuOpen ? <X size={25} /> : <Menu size={25} />}
        </button>
      </nav>

      <AnimatePresence>
        {isMenuOpen && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-gray-100 bg-white px-6 md:hidden">
            <div className="flex flex-col gap-5 py-5">
              {links.map((link) => (
                <NavLink key={link.to} to={link.to} end={link.end} onClick={closeMenu} className={navLinkClass}>{link.label}</NavLink>
              ))}
              {isCustomer && <NavLink to="/orders" onClick={closeMenu} className={navLinkClass}>My Orders</NavLink>}
              {isOwner && <NavLink to="/dashboard" onClick={closeMenu} className={navLinkClass}>Dashboard</NavLink>}
              {!isOwner && <CartLink cartCount={cartCount} onClick={closeMenu} />}
              {user ? (
                <button type="button" onClick={handleLogout} className="text-left text-sm font-semibold text-red-600">Logout ({user.name})</button>
              ) : (
                <>
                  <Link to="/login" onClick={closeMenu} className="text-sm font-semibold text-gray-700">Login</Link>
                  <Link to="/register" onClick={closeMenu} className="rounded-lg bg-green-800 px-5 py-3 text-center text-sm font-semibold text-white">Sign Up</Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

export default Navbar;
