
import {
  LayoutDashboard,
  Package,
  Gift,
  ChartNoAxesCombined,
  LogOut,
  Leaf,
  X,
  Store
} from 'lucide-react';

import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';

import { logout as logoutAction } from '../../features/auth/authSlice';

export default function Sidebar({ mobileOpen, closeSidebar }) {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const store = useSelector((state) => state.auth.user?.store);

  const links = [
    { name: 'Overview', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Inventory', path: '/inventory', icon: Package },
    { name: 'Mystery Boxes', path: '/mystery-boxes', icon: Gift },
    { name: 'Impact Analytics', path: '/analytics', icon: ChartNoAxesCombined }
  ];

    function logout() {
    dispatch(logoutAction());
    navigate('/login', { replace: true });
  }


  return (
    <>
      {mobileOpen && (
        <div className="sidebar-overlay" onClick={closeSidebar} />
      )}

      <aside className={`owner-sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-icon"><Leaf size={25} /></div>
          <div>
            <h2>ShelfLife</h2>
            <span>OWNER PORTAL</span>
          </div>

          <button className="mobile-close" onClick={closeSidebar} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-store">
          <div className="store-icon"><Store size={20} /></div>
          <div>
            <strong>{store?.name || 'Your Store'}</strong>
            <span>{store?.area || 'Store Owner'}</span>
          </div>
        </div>

        <p className="sidebar-label">MAIN MENU</p>

        <nav className="sidebar-nav">
          {links.map((link) => {
            const Icon = link.icon;
            const active = location.pathname === link.path;

            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={closeSidebar}
                className={`sidebar-link ${active ? 'active' : ''}`}
              >
                {active && <motion.span layoutId="owner-active" className="sidebar-active-bg" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
                <Icon size={19} style={{ position: 'relative' }} />
                <span style={{ position: 'relative' }}>{link.name}</span>
              </Link>
            );
          })}
        </nav>

        <Link to="/" className="sidebar-link" onClick={closeSidebar}>
          <Store size={19} />
          <span>View Shop</span>
        </Link>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <Leaf size={21} />
            <p>Helping the planet, one meal at a time.</p>
          </div>

          <button className="logout-btn" onClick={logout}>
            <LogOut size={19} />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}
