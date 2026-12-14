const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Bia: the cart. Each line is a 15-minute stock reservation.
// The user always comes from the JWT (req.user.id), never from the request body.
module.exports = function cartRoutes({ services }) {
  const router = express.Router();
  router.use(authMiddleware, roleMiddleware('customer'));

  // GET /api/cart
  router.get('/', async (req, res) => {
    res.json({ success: true, ...(await services.reservations.getCart(req.user.id)) });
  });

  // POST /api/cart  { productId, quantity }
  router.post('/', async (req, res) => {
    const { productId, quantity = 1 } = req.body || {};
    if (!productId) return res.status(400).json({ success: false, message: 'productId is required' });
    const line = await services.reservations.reserve(req.user.id, productId, Number(quantity));
    res.status(201).json({ success: true, message: 'Reserved. Pay before the timer runs out (at most 15 minutes).', item: line });
  });

  // DELETE /api/cart/:reservationId
  router.delete('/:reservationId', async (req, res) => {
    await services.reservations.release(req.user.id, req.params.reservationId);
    res.json({ success: true, message: 'Removed from cart' });
  });

  return router;
};
