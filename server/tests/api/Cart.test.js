const request = require('supertest');
const { buildTestApp, PRODUCTS } = require('../helpers/testData');
const { login } = require('../helpers/login');

// Bia: the cart is protected and always belongs to the logged-in user
describe('Cart API Tests', () => {
  let app;
  let token;
  beforeEach(async () => {
    ({ app } = buildTestApp());
    token = await login(app, 'usman@test.com');
  });

  const auth = (req) => req.set('Authorization', `Bearer ${token}`);

  test('needs a login', async () => {
    expect((await request(app).get('/api/cart')).statusCode).toBe(401);
  });

  test('store owners cannot use the cart', async () => {
    const ownerToken = await login(app, 'owner@test.com');
    expect((await request(app).get('/api/cart').set('Authorization', `Bearer ${ownerToken}`)).statusCode).toBe(403);
  });

  test('should add a product and show the total', async () => {
    const add = await auth(request(app).post('/api/cart')).send({ productId: PRODUCTS.cake, quantity: 2 });
    expect(add.statusCode).toBe(201);

    const cart = await auth(request(app).get('/api/cart'));
    expect(cart.body).toMatchObject({ itemCount: 2, subtotal: 1600 });
  });

  test('should refuse more than the stock', async () => {
    const res = await auth(request(app).post('/api/cart')).send({ productId: PRODUCTS.bread, quantity: 2 });
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/Only 1 left/);
  });

  test('should remove a product from the cart', async () => {
    const add = await auth(request(app).post('/api/cart')).send({ productId: PRODUCTS.cake });
    const del = await auth(request(app).delete(`/api/cart/${add.body.item.reservationId}`));
    expect(del.statusCode).toBe(200);
    expect((await auth(request(app).get('/api/cart'))).body.items).toHaveLength(0);
  });

  test("another customer cannot see or remove my cart items", async () => {
    const add = await auth(request(app).post('/api/cart')).send({ productId: PRODUCTS.cake });
    const sania = await login(app, 'sania@test.com');
    const theirCart = await request(app).get('/api/cart').set('Authorization', `Bearer ${sania}`);
    expect(theirCart.body.items).toHaveLength(0);
    const del = await request(app).delete(`/api/cart/${add.body.item.reservationId}`).set('Authorization', `Bearer ${sania}`);
    expect(del.statusCode).toBe(404);
  });
});
