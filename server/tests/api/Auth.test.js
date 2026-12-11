const request = require('supertest');
const { buildTestApp } = require('../helpers/testData');

// Bia: authentication API
describe('Authentication API Tests', () => {
  let app;
  beforeEach(() => ({ app } = buildTestApp()));

  test('GET /api/ping answers pong (health check)', async () => {
    const res = await request(app).get('/api/ping');
    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe('pong');
  });

  test('should register a new customer and return a token', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Test User', email: 'new@example.com', password: 'test123456' });
    expect(res.statusCode).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.role).toBe('customer');
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  test('should refuse a duplicate email with 409', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'X', email: 'usman@test.com', password: 'test123456' });
    expect(res.statusCode).toBe(409);
  });

  test('should login and return a JWT token', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'usman@test.com', password: 'secret123' });
    expect(res.statusCode).toBe(200);
    expect(res.body.token.split('.')).toHaveLength(3);
  });

  test('should reject an incorrect password', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'usman@test.com', password: 'wrongpassword' });
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('GET /api/auth/me needs a valid token', async () => {
    expect((await request(app).get('/api/auth/me')).statusCode).toBe(401);
    expect((await request(app).get('/api/auth/me').set('Authorization', 'Bearer not.a.token')).statusCode).toBe(401);

    const login = await request(app).post('/api/auth/login').send({ email: 'owner@test.com', password: 'secret123' });
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`);
    expect(me.statusCode).toBe(200);
    expect(me.body.user.store.name).toBe('Daily Bake Bakery');
  });

  test('broken JSON gets a JSON error, not an HTML page', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad');
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/not valid JSON/);
  });
});
