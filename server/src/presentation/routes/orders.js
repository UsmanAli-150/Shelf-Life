const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Bia: a customer's own orders
module.exports = function orderRoutes({ repos }) {
  const router = express.Router();
  router.use(authMiddleware, roleMiddleware('customer'));

  router.get('/', async (req, res) => {
    const orders = await repos.orders.listByUser(req.user.id);
    res.json({ success: true, count: orders.length, orders });
  });

  router.get('/:id', async (req, res) => {
    const order = await repos.orders.findByIdForUser(req.params.id, req.user.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    res.json({ success: true, order });
  });

  return router;
};
