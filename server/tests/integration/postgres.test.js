/**
 * PostgreSQL integration tests: the critical scenarios, run against a REAL database.
 *
 * The normal tests use in-memory arrays, which cannot show row-locking, deadlocks or
 * rollbacks. These can. They run only when TEST_DATABASE_URL is set, for example:
 *
 *   TEST_DATABASE_URL=postgresql://postgres:pw@localhost:5432/shelflife_test npm run test:integration
 *
 * WARNING: this suite DROPS every table in that database, so the database name must contain "test".
 */
require('reflect-metadata');
const bcrypt = require('bcrypt');
const { DataSource } = require('typeorm');
const entities = require('../../src/infrastructure/db/entities');
const { TypeOrmUnitOfWork, makeRepositories } = require('../../src/infrastructure/repositories/typeorm/TypeOrmUnitOfWork');
const { buildServices } = require('../../src/application/services');
const UserService = require('../../src/application/services/UserService');
const MockPaymentGateway = require('../../src/infrastructure/payments/MockPaymentGateway');
const { AppError } = require('../../src/domain/errors');

const URL_ = process.env.TEST_DATABASE_URL;
const suite = URL_ ? describe : describe.skip;
if (URL_ && !/test/i.test(new URL(URL_).pathname)) {
  throw new Error('TEST_DATABASE_URL must point to a database whose name contains "test" (this suite drops every table).');
}

const HOUR = 60 * 60 * 1000;

suite('PostgreSQL: critical scenarios', () => {
  let ds, repos, unitOfWork, services, counter = 0;

  beforeAll(async () => {
    ds = new DataSource({
      type: 'postgres',
      url: URL_,
      ssl: process.env.TEST_DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
      entities,
      // listed one by one (like data-source.js), so it also works in a folder such as 'Project (1)'
      migrations: [
        require('../../src/infrastructure/db/migrations/1765400000000-InitialSchema'),
        require('../../src/infrastructure/db/migrations/1766000000000-BoxExpiry'),
      ],
      migrationsTableName: 'migrations',
      synchronize: false,
      extra: { max: 30 },
    });
    await ds.initialize();
    await ds.dropDatabase();
    await ds.runMigrations();
    repos = makeRepositories(ds.manager);
    unitOfWork = new TypeOrmUnitOfWork(ds);
    services = buildServices({ repos, unitOfWork, paymentGateway: new MockPaymentGateway(), saltRounds: 4 });
  });

  afterAll(async () => {
    if (ds && ds.isInitialized) await ds.destroy();
  });

  beforeEach(async () => {
    await ds.query('TRUNCATE order_items, orders, mystery_boxes, reservations, products, categories, stores, users RESTART IDENTITY CASCADE');
  });

  // ---- small helpers -------------------------------------------------------------------
  const hash = bcrypt.hashSync('secret123', 4);
  async function makeUser(role = 'customer') {
    counter += 1;
    return repos.users.create({ name: `User ${counter}`, email: `user${counter}@test.com`, passwordHash: hash, role });
  }
  async function makeShop(quantity) {
    const category = (await ds.manager.findOneBy('Category', { slug: 'bakery' })) || (await ds.manager.save('Category', { name: 'Bakery', slug: 'bakery' }));
    const owner = await makeUser('storeOwner');
    const store = await repos.stores.create({ ownerId: owner.id, name: 'Test Bakery', area: 'D Ground' });
    const product = await repos.products.create({
      storeId: store.id, categoryId: category.id, name: 'Cake', description: '', imageUrl: null,
      originalPrice: 1000, quantity, weightGrams: 500, expiresAt: new Date(Date.now() + 10 * HOUR), isActive: true,
    });
    return { store, product };
  }
  const shelf = async (productId) => (await repos.products.findById(productId)).quantity;
  const activeUnits = async (productId) => {
    const [row] = await ds.query("SELECT COALESCE(SUM(quantity), 0)::int AS n FROM reservations WHERE product_id = $1 AND status = 'active'", [productId]);
    return row.n;
  };
  /** A hold whose 15 minutes already ran out (stock is taken off the shelf like a real reserve would). */
  async function makeExpiredHold(userId, product, quantity) {
    await repos.products.update(product.id, { quantity: (await shelf(product.id)) - quantity });
    return repos.reservations.create({ userId, productId: product.id, quantity, unitPrice: 500, status: 'active', expiresAt: new Date(Date.now() - 60 * 1000) });
  }
  const expectOnlyBusinessErrors = (results) => {
    for (const r of results.filter((x) => x.status === 'rejected')) {
      expect(r.reason).toBeInstanceOf(AppError); // a database error (such as a deadlock, code 40P01) would fail here
    }
  };

  // ---- the scenarios -------------------------------------------------------------------
  test('12 shoppers race for 3 units: exactly 3 win and stock never goes below zero', async () => {
    const { product } = await makeShop(3);
    const shoppers = await Promise.all(Array.from({ length: 12 }, () => makeUser()));
    const results = await Promise.allSettled(shoppers.map((u) => services.reservations.reserve(u.id, product.id, 1)));

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(3);
    expectOnlyBusinessErrors(results);
    expect(await shelf(product.id)).toBe(0);
    expect(await activeUnits(product.id)).toBe(3);
  });

  test('reserve, remove and cleanup running together: no deadlock and no stock created or lost', async () => {
    const TOTAL = 12;
    const { product } = await makeShop(TOTAL);
    const shoppers = await Promise.all(Array.from({ length: 10 }, () => makeUser()));
    // some old holds for cleanup to release while shoppers are busy
    for (const u of shoppers.slice(0, 4)) await makeExpiredHold(u.id, product, 1);

    const work = [];
    for (let i = 0; i < 10; i += 1) {
      const u = shoppers[i % shoppers.length];
      work.push(services.reservations.reserve(u.id, product.id, 1).then((line) => services.reservations.release(u.id, line.reservationId)));
      work.push(services.cleanup.runOnce());
      work.push(services.reservations.reserve(shoppers[(i + 5) % shoppers.length].id, product.id, 1));
    }
    const results = await Promise.allSettled(work);

    expectOnlyBusinessErrors(results);
    // Conservation: every unit is either on the shelf or held by an active reservation.
    expect((await shelf(product.id)) + (await activeUnits(product.id))).toBe(TOTAL);
  });

  test('removing the same hold twice at once puts the stock back only once', async () => {
    const { product } = await makeShop(5);
    const user = await makeUser();
    const line = await services.reservations.reserve(user.id, product.id, 2);
    expect(await shelf(product.id)).toBe(3);

    const results = await Promise.allSettled([
      services.reservations.release(user.id, line.reservationId),
      services.reservations.release(user.id, line.reservationId),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expectOnlyBusinessErrors(results);
    expect(await shelf(product.id)).toBe(5);
  });

  test('cleanup and "remove" racing on an expired hold return its stock exactly once', async () => {
    for (let round = 0; round < 5; round += 1) {
      const { product } = await makeShop(5);
      const user = await makeUser();
      const hold = await makeExpiredHold(user.id, product, 2);
      const results = await Promise.allSettled([
        services.cleanup.runOnce(),
        services.reservations.release(user.id, hold.id),
        services.cleanup.runOnce(),
      ]);
      expectOnlyBusinessErrors(results);
      expect(await shelf(product.id)).toBe(5);
    }
  });

  test('checkout and cleanup at the same moment never convert and release the same hold', async () => {
    const { product } = await makeShop(5);
    const user = await makeUser();
    const line = await services.reservations.reserve(user.id, product.id, 2);
    await ds.query('UPDATE reservations SET expires_at = now() + interval \'1 second\' WHERE id = $1', [line.reservationId]);
    await new Promise((resolve) => setTimeout(resolve, 1300));

    // The hold has run out. Checkout must refuse it, and cleanup must put the stock back once.
    const results = await Promise.allSettled([services.checkout.checkout(user.id, { paymentMethod: 'cash' }), services.cleanup.runOnce()]);
    expectOnlyBusinessErrors(results);
    expect(await shelf(product.id)).toBe(5);
    expect(await ds.query('SELECT COUNT(*)::int AS n FROM orders')).toEqual([{ n: 0 }]);
  });

  test('registration: if the store cannot be saved, the user is rolled back too', async () => {
    const failingUnitOfWork = {
      run: (work) => ds.transaction((manager) => {
        const tx = makeRepositories(manager);
        tx.stores.create = async () => { throw new Error('store failed'); };
        return work(tx);
      }),
    };
    const users = new UserService(repos, { saltRounds: 4, unitOfWork: failingUnitOfWork });
    await expect(users.registerUser({ name: 'Owner', email: 'rollback@test.com', password: 'secret123', role: 'storeOwner', storeName: 'Shop' })).rejects.toThrow('store failed');
    expect(await ds.query("SELECT COUNT(*)::int AS n FROM users WHERE email = 'rollback@test.com'")).toEqual([{ n: 0 }]);
  });

  test('registration: 6 sign-ups with one email at once give 1 account and 5 conflicts (never a server error)', async () => {
    const attempt = () => services.users.registerUser({ name: 'Same', email: 'same@test.com', password: 'secret123' });
    const results = await Promise.allSettled(Array.from({ length: 6 }, attempt));
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    for (const r of results.filter((x) => x.status === 'rejected')) expect(r.reason).toMatchObject({ status: 409 });
    expect(await ds.query("SELECT COUNT(*)::int AS n FROM users WHERE email = 'same@test.com'")).toEqual([{ n: 1 }]);
  });

  test('Mystery Box: the same product on two lines is merged and stock stays correct', async () => {
    const { store, product } = await makeShop(5);
    await expect(
      services.boxes.create(store.id, { title: 'Too many', items: [{ productId: product.id, quantity: 3 }, { productId: product.id, quantity: 3 }] }),
    ).rejects.toMatchObject({ status: 400 });
    expect(await shelf(product.id)).toBe(5);

    const box = await services.boxes.create(store.id, { title: 'Fine', items: [{ productId: product.id, quantity: 2 }, { productId: product.id, quantity: 2 }] });
    expect(box.itemCount).toBe(4);
    expect(await shelf(product.id)).toBe(1);
  });

  test('Mystery Box: two owners-worth of simultaneous boxes on one product cannot oversell it', async () => {
    const { store, product } = await makeShop(6);
    const make = (title) => services.boxes.create(store.id, { title, items: [{ productId: product.id, quantity: 4 }] });
    const results = await Promise.allSettled([make('A'), make('B'), make('C')]);
    expect(results.filter((r) => r.status === 'fulfilled').length).toBeLessThanOrEqual(1);
    expectOnlyBusinessErrors(results);
    expect(await shelf(product.id)).toBeGreaterThanOrEqual(0);
  });

  test('Product update: an expiry date in the past is refused', async () => {
    const { store, product } = await makeShop(3);
    await expect(
      services.inventory.update(store.id, product.id, { expiresAt: new Date(Date.now() - HOUR).toISOString() }),
    ).rejects.toMatchObject({ status: 400 });
    await expect(services.inventory.update(store.id, product.id, { expiresAt: null })).rejects.toMatchObject({ status: 400 });
  });
  // ---- Round 3 (14 December): stock and expiry fixes -------------------------------------
  test('owner saves the stock while 10 shoppers reserve: refused (409) or applied, never stock from nowhere', async () => {
    for (let round = 0; round < 5; round += 1) {
      await ds.query('TRUNCATE order_items, orders, mystery_boxes, reservations, products, categories, stores, users RESTART IDENTITY CASCADE');
      const { store, product } = await makeShop(10);
      const shoppers = await Promise.all(Array.from({ length: 10 }, () => makeUser()));
      const ownerSave = services.inventory.update(store.id, product.id, { quantity: 20, expectedQuantity: 10 });
      const results = await Promise.allSettled([ownerSave, ...shoppers.map((u) => services.reservations.reserve(u.id, product.id, 1))]);
      expectOnlyBusinessErrors(results);
      const total = (await shelf(product.id)) + (await activeUnits(product.id));
      if (results[0].status === 'fulfilled') expect(total).toBe(20);
      else {
        expect(results[0].reason).toMatchObject({ status: 409 });
        expect(total).toBe(10);
      }
    }
  });

  test('owner deletes a product while shoppers reserve and pay: no deadlock, no hold left, nothing sold after', async () => {
    const { store, product } = await makeShop(20);
    const shoppers = await Promise.all(Array.from({ length: 8 }, () => makeUser()));
    for (const u of shoppers.slice(0, 4)) await services.reservations.reserve(u.id, product.id, 1);
    const work = [
      ...shoppers.slice(0, 4).map((u) => services.checkout.checkout(u.id, { paymentMethod: 'cash' })),
      ...shoppers.slice(4).map((u) => services.reservations.reserve(u.id, product.id, 1)),
      services.inventory.remove(store.id, product.id),
    ];
    const results = await Promise.allSettled(work);
    expectOnlyBusinessErrors(results);
    expect(results[results.length - 1].status).toBe('fulfilled');
    expect(await activeUnits(product.id)).toBe(0);
    const [{ n: sold }] = await ds.query('SELECT COALESCE(SUM(quantity), 0)::int AS n FROM order_items WHERE product_id = $1', [product.id]);
    expect((await shelf(product.id)) + sold).toBe(20); // every unit is either sold or back in the (hidden) stock
  });

  test('checkout racing the owner deleting the product, 15 rounds: never a deadlock', async () => {
    for (let round = 0; round < 15; round += 1) {
      await ds.query('TRUNCATE order_items, orders, mystery_boxes, reservations, products, categories, stores, users RESTART IDENTITY CASCADE');
      const { store, product } = await makeShop(5);
      const user = await makeUser();
      await services.reservations.reserve(user.id, product.id, 1);
      const results = await Promise.allSettled([
        services.checkout.checkout(user.id, { paymentMethod: 'cash' }),
        services.inventory.remove(store.id, product.id),
        services.reservations.reserve(user.id, product.id, 1),
      ]);
      expectOnlyBusinessErrors(results);
      expect(await activeUnits(product.id)).toBe(0);
    }
  });

  test('a hold ends when the food expires, so it can never be paid for', async () => {
    const { product } = await makeShop(5);
    await ds.query("UPDATE products SET expires_at = now() + interval '2 seconds' WHERE id = $1", [product.id]);
    const user = await makeUser();
    await services.reservations.reserve(user.id, product.id, 1);
    await new Promise((resolve) => setTimeout(resolve, 2300));
    await expect(services.checkout.checkout(user.id, { paymentMethod: 'cash' })).rejects.toMatchObject({ status: 400 });
    expect(await services.cleanup.runOnce()).toBe(1);
    expect(await shelf(product.id)).toBe(5);
  });

  test('a Mystery Box whose food expired is not listed and cannot be bought', async () => {
    const { store, product } = await makeShop(5);
    const box = await services.boxes.create(store.id, { title: 'Box', items: [{ productId: product.id, quantity: 2 }] });
    expect(new Date(box.expiresAt).getTime()).toBe(new Date(product.expiresAt).getTime());
    expect(await repos.boxes.listAvailable(new Date())).toHaveLength(1);

    await ds.query("UPDATE mystery_boxes SET expires_at = now() - interval '1 minute' WHERE id = $1", [box.id]);
    expect(await repos.boxes.listAvailable(new Date())).toHaveLength(0);
    const user = await makeUser();
    await expect(services.boxes.buy(user.id, box.id, { paymentMethod: 'cash' })).rejects.toMatchObject({ status: 409 });
  });

  // Keep this test LAST: it rebuilds the schema to check the migration on a database that already has boxes.
  test('migration: boxes that existed before the expiry column get the earliest expiry of their items', async () => {
    await ds.dropDatabase();
    const InitialSchema = require('../../src/infrastructure/db/migrations/1765400000000-InitialSchema');
    const BoxExpiry = require('../../src/infrastructure/db/migrations/1766000000000-BoxExpiry');
    const runner = ds.createQueryRunner();
    await new InitialSchema().up(runner);
    const [owner] = await runner.query("INSERT INTO users (name, email, password_hash, role) VALUES ('O', 'o@test.com', 'x', 'storeOwner') RETURNING id");
    const [store] = await runner.query("INSERT INTO stores (owner_id, name, area) VALUES ($1, 'S', 'A') RETURNING id", [owner.id]);
    await runner.query("INSERT INTO categories (name, slug) VALUES ('Bakery', 'bakery')");
    const insertProduct = (hours) => runner.query(
      "INSERT INTO products (store_id, category_id, name, original_price, quantity, weight_grams, expires_at) VALUES ($1, 1, 'P', 100, 1, 100, now() + ($2 || ' hours')::interval) RETURNING id, expires_at",
      [store.id, String(hours)],
    );
    const [[soon], [later]] = [await insertProduct(3), await insertProduct(30)];
    const items = JSON.stringify([{ productId: later.id, quantity: 1 }, { productId: soon.id, quantity: 1 }]);
    await runner.query("INSERT INTO mystery_boxes (store_id, title, price, worth, item_count, weight_grams, items) VALUES ($1, 'Old box', 50, 100, 2, 200, $2)", [store.id, items]);

    await new BoxExpiry().up(runner);
    const [box] = await runner.query('SELECT expires_at FROM mystery_boxes');
    expect(new Date(box.expires_at).getTime()).toBe(new Date(soon.expires_at).getTime());
    await runner.release();

    // put the schema back the normal way for any later run
    await ds.dropDatabase();
    await ds.runMigrations();
  });
});
