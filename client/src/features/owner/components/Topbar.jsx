import { Menu } from 'lucide-react';
import { useSelector } from 'react-redux';

export default function Topbar({ title, openSidebar }) {
  const user = useSelector((state) => state.auth.user);
  const initials = (user?.store?.name || 'SL').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <header className="owner-topbar">
      <button className="mobile-menu" onClick={openSidebar} aria-label="Open menu">
        <Menu size={23} />
      </button>

      <div>
        <h2>{title}</h2>
        <p>Welcome back, {user?.name?.split(' ')[0] || 'Store Owner'}!</p>
      </div>

      <div className="topbar-profile">
        <div className="profile-avatar">{initials}</div>
        <div className="profile-info">
          <strong>{user?.store?.name || 'Your Store'}</strong>
          <span>{user?.store?.area || 'Owner Account'}</span>
        </div>
      </div>
    </header>
  );
}
