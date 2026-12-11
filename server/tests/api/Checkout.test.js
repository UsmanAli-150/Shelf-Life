const request = require('supertest');
const { buildTestApp, PRODUCTS } = require('../helpers/testData');
const { login } = require('../helpers/login');

// Bia: checkout and orders
describe('Checkout and Orders API Tests', () => {
  let app;
  let token;
  beforeEach(async () => {
    ({ app } = buildTestApp());
    token = await login(app, 'usman@test.com');
  });
  const auth = (req) => req.set('Authorization', `Bearer ${token}`);

  test('should reject checkout when the cart is empty', async () => {
    const res = await auth(request(app).post('/api/checkout')).send({ paymentMethod: 'card' });
    expect(res.statusCode).toBe(400);
  });

  test('should place an order with the mock payment and clear the cart', async () => {
    await auth(request(app).post('/api/cart')).send({ productId: PRODUCTS.cake, quantity: 2 });
    const res = await auth(request(app).post('/api/checkout')).send({ paymentMethod: 'jazzcash' });

    expect(res.statusCode).toBe(201);
    expect(res.body.order).toMatchObject({ total: 1600, paymentMethod: 'jazzcash', paymentStatus: 'paid', status: 'confirmed' });
    expect(res.body.order.code).toMatch(/^SL-\d+$/);
    expect((await auth(request(app).get('/api/cart'))).body.items).toHaveLength(0);
  });

  test('stock stays reduced after the order', async () => {
    await auth(request(app).post('/api/cart')).send({ productId: PRODUCTS.cake, quantity: 2 });
    await auth(request(app).post('/api/checkout')).send({ paymentMethod: 'card' });
    const product = await request(app).get(`/api/products/${PRODUCTS.cake}`);
    expect(product.body.product.quantity).toBe(3);
  });

  test("should list the customer's own orders only", async () => {
    await auth(request(app).post('/api/cart')).send({ productId: PRODUCTS.cake });
    const placed = await auth(request(app).post('/api/checkout')).send({ paymentMethod: 'cash' });

    const mine = await auth(request(app).get('/api/orders'));
    expect(mine.body.count).toBe(1);
    expect((await auth(request(app).get(`/api/orders/${placed.body.order.id}`))).statusCode).toBe(200);

    const sania = await login(app, 'sania@test.com');
    const theirs = await request(app).get(`/api/orders/${placed.body.order.id}`).set('Authorization', `Bearer ${sania}`);
    expect(theirs.statusCode).toBe(404);
  });
});
