const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const config = require('../infrastructure/config/env');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

/**
 * Builds the Express app (Bia). The repositories and services are passed in,
 * so the same app runs on PostgreSQL (server.js) and on in-memory data (tests).
 */
function createApp({ repos, services, now = () => new Date() }) {
  const app = express();
  const deps = { repos, services, now };

  // On Render/Heroku the app sits behind one proxy: trust it so the rate limiter sees real IPs
  app.set('trust proxy', 1);

  // Middleware
  app.use(helmet());
  app.use(cors({ origin: config.clientOrigins }));
  app.use(express.json({ limit: '2mb' })); // product photos are sent as small data URLs

  // Home route
  app.get('/', (req, res) => {
    res.json({ success: true, message: 'Welcome to ShelfLife Backend API! Try GET /api/ping' });
  });

  // Health check (Week 3): GET /api/ping -> pong
  app.get('/api/ping', (req, res) => {
    res.json({ success: true, message: 'pong', time: new Date().toISOString() });
  });

  // Authentication routes
  const authRouter = require('./routes/auth')(deps);
  app.use('/api/auth', authRouter);
  app.use('/api', require('./routes/users')(deps, authRouter.handlers));

  // Customer routes
  app.use('/api/products', require('./routes/products')(deps));
  app.use('/api/categories', require('./routes/categories')(deps));
  app.use('/api/cart', require('./routes/cart')(deps));
  app.use('/api/checkout', require('./routes/checkout')(deps));
  app.use('/api/orders', require('./routes/orders')(deps));
  app.use('/api/mystery-boxes', require('./routes/mysteryBoxes')(deps));

  // Store Owner routes
  app.use('/api/owner', require('./routes/owner')(deps));

  app.use('/api', notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = createApp;
