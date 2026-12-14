import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import EmptyState from '../../../shared/ui/EmptyState';

export default function NotFound() {
  return (
    <main className="mx-auto min-h-[70vh] max-w-2xl px-6 py-20">
      <EmptyState
        icon={SearchX}
        title="Page not found"
        text="This page does not exist, or the deal has already been rescued."
        action={<Link to="/products" className="rounded-xl bg-green-800 px-6 py-3 font-semibold text-white hover:bg-green-900">Explore deals</Link>}
      />
    </main>
  );
}
