const express = require('express');

module.exports = function categoryRoutes({ repos }) {
  const router = express.Router();
  router.get('/', async (req, res) => {
    res.json({ success: true, categories: await repos.categories.list() });
  });
  return router;
};
