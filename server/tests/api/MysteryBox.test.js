const request = require('supertest');
const { buildTestApp, PRODUCTS } = require('../helpers/testData');
const { login } = require('../helpers/login');

// Mystery Rescue Boxes: owner creates, customer buys and sees the contents
describe('Mystery Box API Tests', () => {
  let app;
  let db;
  let ownerToken;
  let customerToken;
  beforeEach(async () => {
    ({ app, db } = buildTestApp());
    ownerToken = await login(app, 'owner@test.com');
    customerToken = await login(app, 'usman@test.com');
  });

  const createBox = () =>
    request(app)
      .post('/api/owner/mystery-boxes')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ title: 'Bakery Surprise', items: [{ productId: PRODUCTS.cake, quantity: 2 }, { productId: PRODUCTS.bread, quantity: 1 }] });

  test('owner creates a box; its items leave the shelf', async () => {
    const res = await createBox();
    expect(res.statusCode).toBe(201);
    expect(res.body.mysteryBox).toMatchObject({ itemCount: 3, worth: 1660, price: 660 });
    expect(db.products.find((p) => p.id === PRODUCTS.cake).quantity).toBe(3);
  });

  test('customers see the box but not what is inside', async () => {
    await createBox();
    const res = await request(app).get('/api/mystery-boxes');
    expect(res.body.boxes).toHaveLength(1);
    expect(res.body.boxes[0].items).toBeUndefined();
  });

  test('buying a box reveals the contents and creates an order', async () => {
    const box = (await createBox()).body.mysteryBox;
    const res = await request(app).post(`/api/mystery-boxes/${box.id}/buy`).set('Authorization', `Bearer ${customerToken}`).send({ paymentMethod: 'easypaisa' });
    expect(res.statusCode).toBe(201);
    expect(res.body.items.map((i) => i.name)).toEqual(['Chocolate Cake', 'Fresh Bread']);
    expect(res.body.order.total).toBe(660);

    const again = await request(app).post(`/api/mystery-boxes/${box.id}/buy`).set('Authorization', `Bearer ${customerToken}`).send({ paymentMethod: 'card' });
    expect(again.statusCode).toBe(409);
  });

  test('removing an unsold box puts the items back', async () => {
    const box = (await createBox()).body.mysteryBox;
    const res = await request(app).delete(`/api/owner/mystery-boxes/${box.id}`).set('Authorization', `Bearer ${ownerToken}`);
    expect(res.statusCode).toBe(200);
    expect(db.products.find((p) => p.id === PRODUCTS.cake).quantity).toBe(5);
  });
});
