const request = require('supertest');
const { buildTestApp, PRODUCTS } = require('../helpers/testData');

// Bia: product listing with search and filters
describe('Products API Tests', () => {
  let app;
  beforeEach(() => ({ app } = buildTestApp()));

  test('lists only products that can be bought (expired ones hidden)', async () => {
    const res = await request(app).get('/api/products');
    expect(res.statusCode).toBe(200);
    expect(res.body.products.map((p) => p.name)).toEqual(['Fresh Bread', 'Strawberries', 'Chocolate Cake']); // soonest expiry first
  });

  test('every product comes with today\'s discounted price', async () => {
    const res = await request(app).get('/api/products');
    const bread = res.body.products.find((p) => p.name === 'Fresh Bread');
    expect(bread).toMatchObject({ originalPrice: 200, currentPrice: 60, discountPercent: 70 });
  });

  test('searches by product or store name', async () => {
    expect((await request(app).get('/api/products?search=straw')).body.products).toHaveLength(1);
    expect((await request(app).get('/api/products?search=daily bake')).body.products).toHaveLength(2);
  });

  test('filters by category and sorts by price', async () => {
    const res = await request(app).get('/api/products?category=bakery&sort=price');
    expect(res.body.products.map((p) => p.name)).toEqual(['Fresh Bread', 'Chocolate Cake']);
  });

  test('returns one product, or 404', async () => {
    expect((await request(app).get(`/api/products/${PRODUCTS.cake}`)).body.product.name).toBe('Chocolate Cake');
    expect((await request(app).get('/api/products/99999')).statusCode).toBe(404);
  });

  test('lists categories', async () => {
    const res = await request(app).get('/api/categories');
    expect(res.body.categories.map((c) => c.slug)).toEqual(['bakery', 'fruits-veg']);
  });
});
