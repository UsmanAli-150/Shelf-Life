const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');

// Bia: the course-outline routes for Week 5.
//   POST /api/users    register a user (same as /api/auth/register)
//   GET  /api/profile  a route protected by the JWT middleware
module.exports = function userRoutes({ services }, { register, profile }) {
  const router = express.Router();
  router.post('/users', ...register);
  router.get('/profile', authMiddleware, profile);
  return router;
};
