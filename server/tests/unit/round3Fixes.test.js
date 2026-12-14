const request = require('supertest');
const { buildTestApp, PRODUCTS } = require('../helpers/testData');
const { login } = require('../helpers/login');

// Round 3 fixes (14 December): five stock / expiry bugs found in the second review.
// Each test failed on the previous version of the code.
const USMAN = '00000000-0000-4000-8000-000000000003';
const SANIA = '00000000-0000-4000-8000-000000000004';
const shelf = (db, id) => db.products.find((p) => p.id === id).quantity;

describe('1. Owner edit form cannot put reserved stock back on the shelf', () => {
  const cakeForm = (overrides) => ({ name: 'Chocolate Cake', categoryId: 1, originalPrice: 900, quantity: 5, expectedQuantity: 5, ...overrides });

  test('stock changed while the form was open -> 409, nothing is saved', async () => {
    const { services, db, ids } = buildTestApp();
    await services.reservations.reserve(USMAN, PRODUCTS.cake, 2); // shelf 5 -> 3
    await expect(services.inventory.update(ids.storeId, PRODUCTS.cake, cakeForm())).rejects.toMatchObject({ status: 409 });
    expect(shelf(db, PRODUCTS.cake)).toBe(3);
    expect(db.products.find((p) => p.id === PRODUCTS.cake).originalPrice).toBe(1000); // price not changed either
  });

  test('a price-only change (no quantity sent) keeps the real stock', async () => {
    const { services, db, ids } = buildTestApp();
    await services.reservations.reserve(USMAN, PRODUCTS.cake, 2);
    const product = await services.inventory.update(ids.storeId, PRODUCTS.cake, { originalPrice: 900 });
    expect(product.originalPrice).toBe(900);
    expect(shelf(db, PRODUCTS.cake)).toBe(3);
  });

  test('a stock change works when nothing changed meanwhile', async () => {
    const { services, db, ids } = buildTestApp();
    await services.inventory.update(ids.storeId, PRODUCTS.cake, { quantity: 9, expectedQuantity: 5 });
    expect(shelf(db, PRODUCTS.cake)).toBe(9);
  });

  test('a bad expectedQuantity is a 400', async () => {
    const { services, ids } = buildTestApp();
    await expect(services.inventory.update(ids.storeId, PRODUCTS.cake, { quantity: 3, expectedQuantity: -1 })).rejects.toMatchObject({ status: 400 });
  });
});

describe('2. A Mystery Box with expired food is not listed or sold', () => {
  test('the box gets the earliest expiry of its items', async () => {
    const { services, ids, db } = buildTestApp();
    const box = await services.boxes.create(ids.storeId, { title: 'Mix', items: [{ productId: PRODUCTS.cake, quantity: 1 }, { productId: PRODUCTS.bread, quantity: 1 }] });
    expect(new Date(box.expiresAt).getTime()).toBe(new Date(db.products.find((p) => p.id === PRODUCTS.bread).expiresAt).getTime());
  });

  test('after the bread expires the box disappears from the list and cannot be bought', async () => {
    const { app, services, ids, now } = buildTestApp();
    const box = await services.boxes.create(ids.storeId, { title: 'Mix', items: [{ productId: PRODUCTS.cake, quantity: 1 }, { productId: PRODUCTS.bread, quantity: 1 }] });
    expect((await request(app).get('/api/mystery-boxes')).body.count).toBe(1);

    now.advance(61); // the bread expired 1 minute ago
    expect((await request(app).get('/api/mystery-boxes')).body.count).toBe(0);
    await expect(services.boxes.buy(USMAN, box.id, { paymentMethod: 'cash' })).rejects.toMatchObject({ status: 409 });
  });

  test('the owner analytics count an expired unsold box as expired, not active', async () => {
    const { services, ids, now } = buildTestApp();
    await services.boxes.create(ids.storeId, { title: 'Mix', items: [{ productId: PRODUCTS.cake, quantity: 1 }, { productId: PRODUCTS.bread, quantity: 1 }] });
    now.advance(61);
    const stats = await services.analytics.forStore(ids.storeId);
    expect(stats.activeBoxes).toBe(0);
    expect(stats.expiredBoxes).toBe(1);
  });
});

describe('3. Food that expires during the 15-minute hold cannot be paid for', () => {
  test('the hold ends when the food expires, not 15 minutes later', async () => {
    const { services, db, now } = buildTestApp();
    now.advance(50); // the bread now expires in 10 minutes
    const line = await services.reservations.reserve(USMAN, PRODUCTS.bread, 1);
    expect(new Date(line.expiresAt).getTime()).toBe(new Date(db.products.find((p) => p.id === PRODUCTS.bread).expiresAt).getTime());

    now.advance(11); // bread expired 1 minute ago
    await expect(services.checkout.checkout(USMAN, { paymentMethod: 'cash' })).rejects.toMatchObject({ status: 400 }); // cart is empty
    expect(await services.cleanup.runOnce()).toBe(1);
  });

  test('checkout double-checks: an expired product in an old hold is refused (409)', async () => {
    const { services, db } = buildTestApp();
    await services.reservations.reserve(USMAN, PRODUCTS.cake, 1);
    db.products.find((p) => p.id === PRODUCTS.cake).expiresAt = new Date(0); // as if it expired in a hold made before this fix
    await expect(services.checkout.checkout(USMAN, { paymentMethod: 'cash' })).rejects.toMatchObject({ status: 409 });
    expect(db.orders).toHaveLength(0);
  });
});

describe('4. A deleted product leaves every cart', () => {
  test('deleting cancels the holds; checkout then has nothing to sell', async () => {
    const { services, db, ids } = buildTestApp();
    await services.reservations.reserve(USMAN, PRODUCTS.cake, 2);
    await services.reservations.reserve(SANIA, PRODUCTS.cake, 1);
    await services.inventory.remove(ids.storeId, PRODUCTS.cake);

    expect(db.reservations.filter((r) => r.status === 'active')).toHaveLength(0);
    await expect(services.checkout.checkout(USMAN, { paymentMethod: 'cash' })).rejects.toMatchObject({ status: 400 });
    expect(db.orders).toHaveLength(0);
  });

  test('checkout double-checks: an inactive product is refused (409)', async () => {
    const { services, db } = buildTestApp();
    await services.reservations.reserve(USMAN, PRODUCTS.cake, 1);
    db.products.find((p) => p.id === PRODUCTS.cake).isActive = false; // as if deleted before this fix
    await expect(services.checkout.checkout(USMAN, { paymentMethod: 'cash' })).rejects.toMatchObject({ status: 409 });
  });
});

describe('5. Adding more does not make the hold last forever', () => {
  test('adding 1 more after 14 minutes keeps the original end time', async () => {
    const { services, now } = buildTestApp();
    const first = await services.reservations.reserve(USMAN, PRODUCTS.cake, 1);
    now.advance(14);
    const second = await services.reservations.reserve(USMAN, PRODUCTS.cake, 1);
    expect(second.expiresAt).toBe(first.expiresAt);
    expect(second.quantity).toBe(2);

    now.advance(2); // 16 minutes after the first add
    expect((await services.reservations.getCart(USMAN)).itemCount).toBe(0);
  });
});

describe('API: the owner edit endpoint', () => {
  test('PUT /api/owner/products/:id answers 409 when the stock changed meanwhile', async () => {
    const { app, services } = buildTestApp();
    await services.reservations.reserve(USMAN, PRODUCTS.cake, 1);
    const token = await login(app, 'owner@test.com');
    const res = await request(app)
      .put(`/api/owner/products/${PRODUCTS.cake}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ quantity: 10, expectedQuantity: 5 });
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/stock changed/i);
  });
});
