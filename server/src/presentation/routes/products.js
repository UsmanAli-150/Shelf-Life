const express = require('express');
const { toProductView } = require('../../application/services/productView');

const SORTS = {
  ending: (a, b) => new Date(a.expiresAt) - new Date(b.expiresAt),
  price: (a, b) => a.currentPrice - b.currentPrice,
  discount: (a, b) => b.discountPercent - a.discountPercent,
};

// Bia: public product list with search, category filter and sorting
module.exports = function productRoutes({ repos, now }) {
  const router = express.Router();

  // GET /api/products?search=bread&category=bakery&sort=price
  router.get('/', async (req, res) => {
    const { search, category, sort = 'ending' } = req.query;
    const current = now();
    const products = (await repos.products.listAvailable({ search, categorySlug: category, now: current }))
      .map((p) => toProductView(p, current))
      .sort(SORTS[sort] || SORTS.ending);
    res.json({ success: true, count: products.length, products });
  });

  // GET /api/products/:id
  router.get('/:id', async (req, res) => {
    const product = await repos.products.findById(req.params.id);
    if (!product || !product.isActive) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    res.json({ success: true, product: toProductView(product, now()) });
  });

  return router;
};
