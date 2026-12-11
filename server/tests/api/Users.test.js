const request = require('supertest');
const { buildTestApp } = require('../helpers/testData');

// Bia: Week 5-6 of the course outline. POST /users and the protected /profile route, tested with Supertest.
describe('/api/users and /api/profile', () => {
  let app;
  beforeEach(() => ({ app } = buildTestApp()));

  test('POST /api/users registers a user and returns a JWT', async () => {
    const res = await request(app).post('/api/users').send({ name: 'Maira', email: 'maira@test.com', password: 'secret123' });
    expect(res.statusCode).toBe(201);
    expect(res.body.user).toMatchObject({ name: 'Maira', email: 'maira@test.com', role: 'customer' });
    expect(res.body.token.split('.')).toHaveLength(3);
  });

  test('POST /api/users rejects a short password', async () => {
    const res = await request(app).post('/api/users').send({ name: 'Maira', email: 'maira@test.com', password: '123' });
    expect(res.statusCode).toBe(400);
  });

  test('GET /api/profile without a token is 401', async () => {
    const res = await request(app).get('/api/profile');
    expect(res.statusCode).toBe(401);
  });

  test('GET /api/profile with a token returns the user', async () => {
    const created = await request(app).post('/api/users').send({ name: 'Tahir', email: 'tahir@test.com', password: 'secret123' });
    const res = await request(app).get('/api/profile').set('Authorization', `Bearer ${created.body.token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.user.email).toBe('tahir@test.com');
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  test('GET /api/profile with a fake token is 401', async () => {
    const res = await request(app).get('/api/profile').set('Authorization', 'Bearer not.a.token');
    expect(res.statusCode).toBe(401);
  });
});
