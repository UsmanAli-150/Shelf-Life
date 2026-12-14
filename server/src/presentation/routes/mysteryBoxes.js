const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const MysteryBoxService = require('../../application/services/MysteryBoxService');

// Customer side of Mystery Boxes: browse (contents hidden) and buy (contents revealed)
module.exports = function mysteryBoxRoutes({ repos, services, now }) {
  const router = express.Router();

  router.get('/', async (req, res) => {
    const boxes = (await repos.boxes.listAvailable(now())).map(MysteryBoxService.publicView);
    res.json({ success: true, count: boxes.length, boxes });
  });

  router.post('/:id/buy', authMiddleware, roleMiddleware('customer'), async (req, res) => {
    const { order, box } = await services.boxes.buy(req.user.id, req.params.id, { paymentMethod: req.body?.paymentMethod });
    res.status(201).json({ success: true, message: 'Mystery Box bought!', order, items: box.items, box: MysteryBoxService.publicView(box) });
  });

  return router;
};
