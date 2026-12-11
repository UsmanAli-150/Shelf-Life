const { AppError } = require('../../domain/errors');

// Unknown /api routes
function notFoundHandler(req, res) {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.originalUrl} not found` });
}

// Every error ends here and becomes a JSON reply (never an HTML error page)
function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ success: false, message: err.message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'The request body is not valid JSON.' });
  }
  console.error(err);
  res.status(500).json({ success: false, message: 'Something went wrong on the server.' });
}

module.exports = { notFoundHandler, errorHandler };
