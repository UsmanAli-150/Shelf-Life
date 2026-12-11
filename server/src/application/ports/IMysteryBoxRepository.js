const notImplemented = require('./notImplemented');

/**
 * Mystery box repository contract.
 * { id, storeId, title, price, worth, itemCount, weightGrams, items: [...],
 *   status: 'available' | 'sold', buyerId, createdAt, soldAt, store: { id, name, area } }
 */
class IMysteryBoxRepository {
  async listAvailable() { throw notImplemented('IMysteryBoxRepository', 'listAvailable'); }
  async listByStore(storeId) { throw notImplemented('IMysteryBoxRepository', 'listByStore'); }
  async findById(id) { throw notImplemented('IMysteryBoxRepository', 'findById'); }
  async findByIdForUpdate(id) { throw notImplemented('IMysteryBoxRepository', 'findByIdForUpdate'); }
  async create(data) { throw notImplemented('IMysteryBoxRepository', 'create'); }
  async update(id, patch) { throw notImplemented('IMysteryBoxRepository', 'update'); }
  async delete(id) { throw notImplemented('IMysteryBoxRepository', 'delete'); }
}

module.exports = IMysteryBoxRepository;
