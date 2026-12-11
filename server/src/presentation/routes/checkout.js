const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Bia: POST /api/checkout { paymentMethod } -> pays (mock) and creates the order
module.exports = function checkoutRoutes({ services }) {
  const router = express.Router();
  router.post('/', authMiddleware, roleMiddleware('customer'), async (req, res) => {
    const order = await services.checkout.checkout(req.user.id, { paymentMethod: req.body?.paymentMethod });
    res.status(201).json({ success: true, message: 'Order placed successfully', order });
  });
  return router;
};
