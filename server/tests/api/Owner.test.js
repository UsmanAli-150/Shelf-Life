const request = require('supertest');
const { buildTestApp, PRODUCTS } = require('../helpers/testData');
const { login } = require('../helpers/login');

// Bia: Store Owner API
describe('Store Owner API Tests', () => {
  let app;
  let ownerToken;
  beforeEach(async () => {
    ({ app } = buildTestApp());
    ownerToken = await login(app, 'owner@test.com');
  });
  const owner = (req) => req.set('Authorization', `Bearer ${ownerToken}`);
  const newProduct = { name: 'Test Brownie', categoryId: 1, originalPrice: 150, quantity: 5, weightGrams: 120, expiresAt: '2026-12-13T12:00:00Z' };

  test('should list only the owner\'s own products', async () => {
    const res = await owner(request(app).get('/api/owner/products'));
    expect(res.statusCode).toBe(200);
    expect(res.body.products.map((p) => p.name).sort()).toEqual(['Chocolate Cake', 'Fresh Bread', 'Old Muffins']);
  });

  test('should allow owner to add a product', async () => {
    const res = await owner(request(app).post('/api/owner/products')).send(newProduct);
    expect(res.statusCode).toBe(201);
    expect(res.body.product).toMatchObject({ name: 'Test Brownie', currentPrice: 120 });
  });

  test('should validate the product form', async () => {
    const res = await owner(request(app).post('/api/owner/products')).send({ ...newProduct, originalPrice: -5 });
    expect(res.statusCode).toBe(400);
  });

  test('should allow owner to update stock', async () => {
    const res = await owner(request(app).put(`/api/owner/products/${PRODUCTS.cake}/stock`)).send({ quantity: 12 });
    expect(res.statusCode).toBe(200);
    expect(res.body.product.quantity).toBe(12);
  });

  test("should not let an owner edit another store's product", async () => {
    const res = await owner(request(app).put(`/api/owner/products/${PRODUCTS.strawberries}`)).send({ quantity: 1 });
    expect(res.statusCode).toBe(404);
  });

  test('should delete a product (it disappears from the shop)', async () => {
    expect((await owner(request(app).delete(`/api/owner/products/${PRODUCTS.cake}`))).statusCode).toBe(200);
    expect((await request(app).get(`/api/products/${PRODUCTS.cake}`)).statusCode).toBe(404);
  });

  test('should allow owner to view analytics', async () => {
    const res = await owner(request(app).get('/api/owner/analytics'));
    expect(res.statusCode).toBe(200);
    expect(res.body.analytics).toMatchObject({ totalProducts: 3, expiredProducts: 1 });
    expect(res.body.analytics.daily).toHaveLength(7);
  });

  test('should prevent customers from using owner routes', async () => {
    const customer = await login(app, 'usman@test.com');
    const res = await request(app).post('/api/owner/products').set('Authorization', `Bearer ${customer}`).send(newProduct);
    expect(res.statusCode).toBe(403);
  });

  test('should reject requests without authentication', async () => {
    expect((await request(app).get('/api/owner/analytics')).statusCode).toBe(401);
  });
});
