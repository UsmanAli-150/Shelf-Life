import { Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { LoaderCircle } from 'lucide-react';

// Maira: pages that need a login. Not logged in -> /login?next=<this page>.
// role="storeOwner" keeps customers out of the owner portal (and the other way round).
export default function ProtectedRoute({ children, role = 'customer' }) {
  const { user, ready } = useSelector((state) => state.auth);
  const location = useLocation();

  if (!ready) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-green-800">
        <LoaderCircle className="animate-spin" size={32} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }

  if (user.role !== role) {
    return <Navigate to={user.role === 'storeOwner' ? '/dashboard' : '/products'} replace />;
  }

  return children;
}
