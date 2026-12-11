const express = require('express');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('express-rate-limit');
const config = require('../../infrastructure/config/env');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Bia: register, login (JWT) and the logged-in user's profile
module.exports = function authRoutes({ services }) {
  const router = express.Router();

  // At most 20 login/register attempts per 15 minutes from one address
  const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
    message: { success: false, message: 'Too many attempts. Please wait a few minutes.' } });

  const signToken = (user) =>
    jwt.sign({ id: user.id, role: user.role, name: user.name }, config.jwtSecret, { expiresIn: '1d' });

  // REGISTER API (customers, or store owners with a store name)
  const register = async (req, res) => {
    const { name, email, password, role, storeName, area } = req.body || {};
    const user = await services.users.registerUser({ name, email, password, role, storeName, area });
    res.status(201).json({ success: true, message: 'Account created successfully', token: signToken(user), user });
  };
  router.post('/register', limiter, register);

  // LOGIN API (JWT Authentication)
  router.post('/login', limiter, async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }
    const user = await services.users.validatePassword(email, password);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    res.status(200).json({ success: true, message: 'Login successful', token: signToken(user), user });
  });

  // PROTECTED PROFILE API
  const profile = async (req, res) => {
    const user = await services.users.getProfile(req.user.id);
    if (!user) return res.status(401).json({ success: false, message: 'Account not found. Please log in again.' });
    res.json({ success: true, user });
  };
  router.get('/me', authMiddleware, profile);

  // CUSTOMER-ONLY TEST API (kept from the first version)
  router.get('/customer-test', authMiddleware, roleMiddleware('customer'), (req, res) => {
    res.json({ success: true, message: 'Customer access granted!', user: req.user });
  });

  // /api/users and /api/profile reuse the same handlers (see routes/users.js)
  router.handlers = { register: [limiter, register], profile };
  return router;
};
