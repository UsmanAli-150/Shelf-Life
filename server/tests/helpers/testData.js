const bcrypt = require('bcrypt');
const createMemoryRepositories = require('../../src/infrastructure/repositories/memory/createMemoryRepositories');
const { buildServices } = require('../../src/application/services');
const MockPaymentGateway = require('../../src/infrastructure/payments/MockPaymentGateway');
const createApp = require('../../src/presentation/app');

const HOUR = 60 * 60 * 1000;

/** A clock the tests can move forward: clock.advance(minutes) */
function makeClock(start = new Date('2026-12-11T12:00:00Z')) {
  let current = new Date(start);
  const now = () => new Date(current);
  now.advance = (minutes) => { current = new Date(current.getTime() + minutes * 60 * 1000); };
  return now;
}

/** Builds an app on in-memory data: 1 owner + store, 2 customers, 4 products. */
function buildTestApp() {
  const now = makeClock();
  const t = now();
  const hash = bcrypt.hashSync('secret123', 4);
  const ownerId = '00000000-0000-4000-8000-000000000001';
  const otherOwnerId = '00000000-0000-4000-8000-000000000002';
  const storeId = '10000000-0000-4000-8000-000000000001';
  const otherStoreId = '10000000-0000-4000-8000-000000000002';

  const { db, repos, unitOfWork } = createMemoryRepositories({
    users: [
      { id: ownerId, name: 'Bakery Owner', email: 'owner@test.com', passwordHash: hash, role: 'storeOwner' },
      { id: otherOwnerId, name: 'Other Owner', email: 'other@test.com', passwordHash: hash, role: 'storeOwner' },
      { id: '00000000-0000-4000-8000-000000000003', name: 'Usman', email: 'usman@test.com', passwordHash: hash, role: 'customer' },
      { id: '00000000-0000-4000-8000-000000000004', name: 'Sania', email: 'sania@test.com', passwordHash: hash, role: 'customer' },
    ],
    stores: [
      { id: storeId, ownerId, name: 'Daily Bake Bakery', area: 'D Ground' },
      { id: otherStoreId, ownerId: otherOwnerId, name: 'Green Basket', area: 'Susan Road' },
    ],
    categories: [
      { id: 1, name: 'Bakery', slug: 'bakery' },
      { id: 2, name: 'Fruits & Veg', slug: 'fruits-veg' },
    ],
    products: [
      { id: '20000000-0000-4000-8000-000000000001', storeId, categoryId: 1, name: 'Chocolate Cake', description: '', imageUrl: null, originalPrice: 1000, quantity: 5, weightGrams: 800, expiresAt: new Date(t.getTime() + 30 * HOUR), isActive: true },
      { id: '20000000-0000-4000-8000-000000000002', storeId, categoryId: 1, name: 'Fresh Bread', description: '', imageUrl: null, originalPrice: 200, quantity: 1, weightGrams: 500, expiresAt: new Date(t.getTime() + 1 * HOUR), isActive: true },
      { id: '20000000-0000-4000-8000-000000000003', storeId: otherStoreId, categoryId: 2, name: 'Strawberries', description: '', imageUrl: null, originalPrice: 400, quantity: 8, weightGrams: 500, expiresAt: new Date(t.getTime() + 10 * HOUR), isActive: true },
      { id: '20000000-0000-4000-8000-000000000004', storeId, categoryId: 1, name: 'Old Muffins', description: '', imageUrl: null, originalPrice: 300, quantity: 4, weightGrams: 300, expiresAt: new Date(t.getTime() - 1 * HOUR), isActive: true },
    ],
  });

  const services = buildServices({ repos, unitOfWork, paymentGateway: new MockPaymentGateway(), now, saltRounds: 4 });
  const app = createApp({ repos, services, now });
  return { app, db, repos, services, now, ids: { ownerId, storeId, otherStoreId } };
}

const PRODUCTS = {
  cake: '20000000-0000-4000-8000-000000000001',
  bread: '20000000-0000-4000-8000-000000000002',
  strawberries: '20000000-0000-4000-8000-000000000003',
  oldMuffins: '20000000-0000-4000-8000-000000000004',
};

module.exports = { buildTestApp, makeClock, PRODUCTS, HOUR };
