const jwt = require('jsonwebtoken');
const config = require('../../infrastructure/config/env');

// Checks the "Authorization: Bearer <token>" header and puts the user on req.user
const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Access denied. Please log in.' });
  }

  try {
    const token = authHeader.split(' ')[1];
    req.user = jwt.verify(token, config.jwtSecret); // { id, role, name }
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Your session has expired. Please log in again.' });
  }
};

module.exports = authMiddleware;
