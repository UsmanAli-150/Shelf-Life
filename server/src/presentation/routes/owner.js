const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Bia: Store Owner endpoints. Every route needs a storeOwner token,
// and every query is limited to that owner's own store.
module.exports = function ownerRoutes({ repos, services }) {
  const router = express.Router();
  router.use(authMiddleware, roleMiddleware('storeOwner'));

  // Find the owner's store once for every request
  router.use(async (req, res, next) => {
    const store = await repos.stores.findByOwnerId(req.user.id);
    if (!store) return res.status(403).json({ success: false, message: 'No store is linked to this account.' });
    req.store = store;
    next();
  });

  // Inventory (products)
  router.get('/products', async (req, res) => {
    res.json({ success: true, products: await services.inventory.list(req.store.id) });
  });
  router.post('/products', async (req, res) => {
    const product = await services.inventory.create(req.store.id, req.body || {});
    res.status(201).json({ success: true, message: 'Product added successfully', product });
  });
  router.put('/products/:id', async (req, res) => {
    const product = await services.inventory.update(req.store.id, req.params.id, req.body || {});
    res.json({ success: true, message: 'Product updated', product });
  });
  // Update product stock only (kept from the first version)
  router.put('/products/:id/stock', async (req, res) => {
    const product = await services.inventory.update(req.store.id, req.params.id, { quantity: req.body?.quantity });
    res.json({ success: true, message: 'Stock updated successfully', product });
  });
  router.delete('/products/:id', async (req, res) => {
    await services.inventory.remove(req.store.id, req.params.id);
    res.json({ success: true, message: 'Product deleted' });
  });

  // Mystery Rescue Boxes
  router.get('/mystery-boxes', async (req, res) => {
    res.json({ success: true, boxes: await repos.boxes.listByStore(req.store.id) });
  });
  router.post('/mystery-boxes', async (req, res) => {
    const box = await services.boxes.create(req.store.id, req.body || {});
    res.status(201).json({ success: true, message: 'Mystery Rescue Box created successfully', mysteryBox: box });
  });
  router.delete('/mystery-boxes/:id', async (req, res) => {
    await services.boxes.remove(req.store.id, req.params.id);
    res.json({ success: true, message: 'Box removed and items returned to stock' });
  });

  // Orders that include this store's items
  router.get('/orders', async (req, res) => {
    res.json({ success: true, items: await repos.orders.listItemsByStore(req.store.id, 30) });
  });

  // Store Owner Analytics API
  router.get('/analytics', async (req, res) => {
    res.json({ success: true, store: { id: req.store.id, name: req.store.name, area: req.store.area }, analytics: await services.analytics.forStore(req.store.id) });
  });

  return router;
};
