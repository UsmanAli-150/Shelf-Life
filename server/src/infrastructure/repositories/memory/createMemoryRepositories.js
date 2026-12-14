/**
 * In-memory versions of every repository interface.
 *
 * They are used by the Jest and Supertest tests so the tests run without a
 * database. Because the services only know the interfaces, the same service
 * code runs against PostgreSQL in the app and against these arrays in tests.
 */
const crypto = require('crypto');
const IUserRepository = require('../../../application/ports/IUserRepository');
const IStoreRepository = require('../../../application/ports/IStoreRepository');
const ICategoryRepository = require('../../../application/ports/ICategoryRepository');
const IProductRepository = require('../../../application/ports/IProductRepository');
const IReservationRepository = require('../../../application/ports/IReservationRepository');
const IOrderRepository = require('../../../application/ports/IOrderRepository');
const IMysteryBoxRepository = require('../../../application/ports/IMysteryBoxRepository');
const IUnitOfWork = require('../../../application/ports/IUnitOfWork');

const copy = (value) => (value == null ? value : structuredClone(value));
const time = (date) => new Date(date).getTime();

function createMemoryRepositories(seed = {}) {
  const db = {
    users: [],
    stores: [],
    categories: [],
    products: [],
    reservations: [],
    orders: [],
    orderItems: [],
    boxes: [],
    ...seed,
  };
  let nextOrderId = 1;
  let nextOrderItemId = 1;

  const withRelations = (product) =>
    product && {
      ...product,
      store: db.stores.find((s) => s.id === product.storeId),
      category: db.categories.find((c) => c.id === product.categoryId),
    };

  class Users extends IUserRepository {
    async findById(id) { return copy(db.users.find((u) => u.id === id) || null); }
    async findByEmail(email) {
      const wanted = String(email).trim().toLowerCase();
      return copy(db.users.find((u) => u.email === wanted) || null);
    }
    async create(data) {
      const user = { id: crypto.randomUUID(), createdAt: new Date(), ...data };
      db.users.push(user);
      return copy(user);
    }
  }

  class Stores extends IStoreRepository {
    async findById(id) { return copy(db.stores.find((s) => s.id === id) || null); }
    async findByOwnerId(ownerId) { return copy(db.stores.find((s) => s.ownerId === ownerId) || null); }
    async create(data) {
      const store = { id: crypto.randomUUID(), createdAt: new Date(), ...data };
      db.stores.push(store);
      return copy(store);
    }
  }

  class Categories extends ICategoryRepository {
    async list() { return copy(db.categories); }
    async findById(id) { return copy(db.categories.find((c) => c.id === Number(id)) || null); }
  }

  class Products extends IProductRepository {
    async listAvailable({ search, categorySlug, now = new Date() } = {}) {
      const term = search ? search.trim().toLowerCase() : '';
      return copy(
        db.products
          .map(withRelations)
          .filter((p) => p.isActive && p.quantity > 0 && time(p.expiresAt) > time(now))
          .filter((p) => !term || p.name.toLowerCase().includes(term) || p.store.name.toLowerCase().includes(term))
          .filter((p) => !categorySlug || categorySlug === 'all' || p.category.slug === categorySlug)
          .sort((a, b) => time(a.expiresAt) - time(b.expiresAt)),
      );
    }
    async findById(id) { return copy(withRelations(db.products.find((p) => p.id === id)) || null); }
    async findByIdForUpdate(id) { return this.findById(id); }
    async listByStore(storeId) {
      return copy(
        db.products
          .filter((p) => p.storeId === storeId && p.isActive)
          .map(withRelations)
          .sort((a, b) => time(a.expiresAt) - time(b.expiresAt)),
      );
    }
    async create(data) {
      const product = { id: crypto.randomUUID(), description: '', isActive: true, weightGrams: 500, createdAt: new Date(), ...data };
      db.products.push(product);
      return this.findById(product.id);
    }
    async update(id, patch) {
      Object.assign(db.products.find((p) => p.id === id), patch);
      return this.findById(id);
    }
  }

  const reservationView = (r) => r && { ...r, product: withRelations(db.products.find((p) => p.id === r.productId)) };
  const isActive = (r, now) => r.status === 'active' && time(r.expiresAt) > time(now);

  class Reservations extends IReservationRepository {
    async create(data) {
      const reservation = { id: crypto.randomUUID(), createdAt: new Date(), ...data };
      db.reservations.push(reservation);
      return this.findById(reservation.id);
    }
    async findById(id) { return copy(reservationView(db.reservations.find((r) => r.id === id)) || null); }
    async findActiveByUser(userId, now = new Date()) {
      return copy(db.reservations.filter((r) => r.userId === userId && isActive(r, now)).map(reservationView));
    }
    async findActiveByUserForUpdate(userId, now = new Date()) { return this.findActiveByUser(userId, now); }
    async findActiveByUserAndProduct(userId, productId, now = new Date()) {
      return copy(reservationView(db.reservations.find((r) => r.userId === userId && r.productId === productId && isActive(r, now))) || null);
    }
    async countActiveByUser(userId, now = new Date()) {
      return db.reservations.filter((r) => r.userId === userId && isActive(r, now)).length;
    }
    async findExpiredCandidates(now = new Date(), limit = 100) {
      return copy(db.reservations.filter((r) => r.status === 'active' && time(r.expiresAt) <= time(now)).slice(0, limit));
    }
    async findByIdForUpdate(id) { return this.findById(id); }
    async findActiveByProductForUpdate(productId) {
      return copy(db.reservations.filter((r) => r.productId === productId && r.status === 'active').map(reservationView));
    }
    async findExpiredForUpdate(now = new Date(), limit = 100) {
      return copy(db.reservations.filter((r) => r.status === 'active' && time(r.expiresAt) <= time(now)).slice(0, limit));
    }
    async update(id, patch) {
      Object.assign(db.reservations.find((r) => r.id === id), patch);
      return this.findById(id);
    }
  }

  const orderView = (o) => o && {
    ...o,
    code: `SL-${1000 + o.id}`,
    items: db.orderItems.filter((i) => i.orderId === o.id),
  };

  class Orders extends IOrderRepository {
    async create(order, items) {
      const saved = { id: nextOrderId++, status: 'confirmed', createdAt: new Date(), ...order };
      db.orders.push(saved);
      items.forEach((item) => db.orderItems.push({ id: nextOrderItemId++, productId: null, mysteryBoxId: null, ...item, orderId: saved.id }));
      return copy(orderView(saved));
    }
    async listByUser(userId) {
      return copy(db.orders.filter((o) => o.userId === userId).sort((a, b) => b.id - a.id).map(orderView));
    }
    async findByIdForUser(id, userId) {
      return copy(orderView(db.orders.find((o) => o.id === Number(id) && o.userId === userId)) || null);
    }
    async listItemsByStore(storeId, limit = 20) {
      return copy(
        db.orderItems
          .filter((i) => i.storeId === storeId)
          .map((i) => {
            const order = db.orders.find((o) => o.id === i.orderId);
            const customer = db.users.find((u) => u.id === order.userId);
            return { ...i, orderCode: `SL-${1000 + order.id}`, status: order.status, paymentMethod: order.paymentMethod, createdAt: order.createdAt, customerName: customer ? customer.name : '' };
          })
          .reverse()
          .slice(0, limit),
      );
    }
    async getStoreStats(storeId) {
      const items = db.orderItems.filter((i) => i.storeId === storeId);
      return {
        ordersCount: new Set(items.map((i) => i.orderId)).size,
        itemsSold: items.reduce((s, i) => s + i.quantity, 0),
        moneyRecovered: items.reduce((s, i) => s + i.quantity * i.unitPrice, 0),
        foodSavedGrams: items.reduce((s, i) => s + i.quantity * i.weightGrams, 0),
      };
    }
    async getStoreDailyRevenue(storeId, days = 7, now = new Date()) {
      const result = [];
      for (let d = days - 1; d >= 0; d--) {
        const day = new Date(now);
        day.setUTCDate(day.getUTCDate() - d);
        const date = day.toISOString().slice(0, 10);
        const items = db.orderItems.filter((i) => {
          const order = db.orders.find((o) => o.id === i.orderId);
          return i.storeId === storeId && new Date(order.createdAt).toISOString().slice(0, 10) === date;
        });
        result.push({
          date,
          revenue: items.reduce((s, i) => s + i.quantity * i.unitPrice, 0),
          foodSavedGrams: items.reduce((s, i) => s + i.quantity * i.weightGrams, 0),
        });
      }
      return result;
    }
  }

  const boxView = (b) => b && { ...b, store: db.stores.find((s) => s.id === b.storeId) };

  class Boxes extends IMysteryBoxRepository {
    async listAvailable(now = new Date()) {
      return copy(db.boxes.filter((b) => b.status === 'available' && time(b.expiresAt) > time(now)).map(boxView));
    }
    async listByStore(storeId) { return copy(db.boxes.filter((b) => b.storeId === storeId).map(boxView)); }
    async findById(id) { return copy(boxView(db.boxes.find((b) => b.id === id)) || null); }
    async findByIdForUpdate(id) { return this.findById(id); }
    async create(data) {
      const box = { id: crypto.randomUUID(), status: 'available', buyerId: null, soldAt: null, createdAt: new Date(), ...data };
      db.boxes.push(box);
      return this.findById(box.id);
    }
    async update(id, patch) {
      Object.assign(db.boxes.find((b) => b.id === id), patch);
      return this.findById(id);
    }
    async delete(id) { db.boxes = db.boxes.filter((b) => b.id !== id); }
  }

  const repos = {
    users: new Users(),
    stores: new Stores(),
    categories: new Categories(),
    products: new Products(),
    reservations: new Reservations(),
    orders: new Orders(),
    boxes: new Boxes(),
  };

  // Runs one piece of work at a time, which is how the row locks behave for one product.
  // If the work throws, the arrays are put back exactly as they were (a "rollback").
  let queue = Promise.resolve();
  class MemoryUnitOfWork extends IUnitOfWork {
    async run(work) {
      const result = queue.then(async () => {
        const snapshot = structuredClone(db);
        try {
          return await work(repos);
        } catch (error) {
          Object.assign(db, snapshot);
          throw error;
        }
      });
      queue = result.catch(() => {});
      return result;
    }
  }

  return { db, repos, unitOfWork: new MemoryUnitOfWork() };
}

module.exports = createMemoryRepositories;
