import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { makeStore } from '../app/store';
import { ToastProvider } from '../components/ui/Toaster';

/** Renders a page with a fresh Redux store, a router and toasts. */
export function renderWithStore(ui, { route = '/', preloadedState } = {}) {
  const store = makeStore(preloadedState);
  const result = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[route]}>
        <ToastProvider>{ui}</ToastProvider>
      </MemoryRouter>
    </Provider>,
  );
  return { store, ...result };
}

const hours = (h) => new Date(Date.now() + h * 3_600_000).toISOString();

export const sampleProducts = [
  {
    id: 'p1', name: 'Fresh Sourdough Bread', description: '', imageUrl: '/images/sourdough.jpg', originalPrice: 400, currentPrice: 120,
    discountPercent: 70, isExpired: false, quantity: 2, weightGrams: 700, expiresAt: hours(1.5),
    category: { id: 1, name: 'Bakery', slug: 'bakery' }, store: { id: 's1', name: 'Daily Bake Bakery', area: 'D Ground' },
  },
  {
    id: 'p2', name: 'Strawberry Box', description: '', imageUrl: '/images/strawberries.jpg', originalPrice: 500, currentPrice: 400,
    discountPercent: 20, isExpired: false, quantity: 8, weightGrams: 500, expiresAt: hours(30),
    category: { id: 3, name: 'Fruits & Veg', slug: 'fruits-veg' }, store: { id: 's2', name: 'Green Basket Store', area: 'Peoples Colony' },
  },
];

export const sampleCategories = [
  { id: 1, name: 'Bakery', slug: 'bakery' },
  { id: 3, name: 'Fruits & Veg', slug: 'fruits-veg' },
];

/** A fake fetch that answers like the ShelfLife API. */
export function mockApi(handlers) {
  return vi.fn(async (url, options = {}) => {
    const path = String(url).replace(/^\/api/, '');
    const key = `${options.method || 'GET'} ${path.split('?')[0]}`;
    const handler = handlers[key];
    if (!handler) return { ok: false, status: 404, json: async () => ({ message: `No mock for ${key}` }) };
    const { status = 200, body } = typeof handler === 'function' ? handler(path, options) : handler;
    return { ok: status < 400, status, json: async () => body };
  });
}
