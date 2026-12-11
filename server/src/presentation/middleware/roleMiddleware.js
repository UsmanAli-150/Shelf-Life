// Only lets through users whose role is in the list, e.g. roleMiddleware('storeOwner')
const roleMiddleware = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !req.user.role) {
    return res.status(401).json({ success: false, message: 'Authentication required.' });
  }
  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Access forbidden. You do not have permission.' });
  }
  next();
};

module.exports = roleMiddleware;
