const notImplemented = require('./notImplemented');

/**
 * Mystery box repository contract.
 * { id, storeId, title, price, worth, itemCount, weightGrams, items: [...],
 *   status: 'available' | 'sold', buyerId, createdAt, soldAt, store: { id, name, area },
 *   expiresAt }   // the earliest expiry of the food inside the box
 */
class IMysteryBoxRepository {
  /** Boxes customers can buy right now: not sold, and the food inside has not expired. */
  async listAvailable(now) { throw notImplemented('IMysteryBoxRepository', 'listAvailable'); }
  async listByStore(storeId) { throw notImplemented('IMysteryBoxRepository', 'listByStore'); }
  async findById(id) { throw notImplemented('IMysteryBoxRepository', 'findById'); }
  async findByIdForUpdate(id) { throw notImplemented('IMysteryBoxRepository', 'findByIdForUpdate'); }
  async create(data) { throw notImplemented('IMysteryBoxRepository', 'create'); }
  async update(id, patch) { throw notImplemented('IMysteryBoxRepository', 'update'); }
  async delete(id) { throw notImplemented('IMysteryBoxRepository', 'delete'); }
}

module.exports = IMysteryBoxRepository;
