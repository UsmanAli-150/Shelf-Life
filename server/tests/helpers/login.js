const request = require('supertest');

async function login(app, email, password = 'secret123') {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res.body.token;
}

module.exports = { login };
