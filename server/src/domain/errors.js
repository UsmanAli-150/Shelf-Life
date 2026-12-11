/**
 * An error the API can show to the user. `status` is the HTTP status code.
 */
class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'AppError';
    this.status = status;
  }
}

const badRequest = (message) => new AppError(400, message);
const unauthorized = (message = 'Please log in first.') => new AppError(401, message);
const forbidden = (message = 'You do not have permission to do this.') => new AppError(403, message);
const notFound = (message = 'Not found.') => new AppError(404, message);
const conflict = (message) => new AppError(409, message);

module.exports = { AppError, badRequest, unauthorized, forbidden, notFound, conflict };
