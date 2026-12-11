const notImplemented = require('./notImplemented');

/**
 * Runs several repository calls as ONE database transaction.
 *
 *   await unitOfWork.run(async (repos) => {
 *     const product = await repos.products.findByIdForUpdate(id); // row is locked
 *     ...
 *   });  // commit here, or rollback if anything throws
 *
 * `repos` has: users, stores, categories, products, reservations, orders, boxes.
 */
class IUnitOfWork {
  async run(work) { throw notImplemented('IUnitOfWork', 'run'); }
}

module.exports = IUnitOfWork;
