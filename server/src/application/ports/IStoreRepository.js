const notImplemented = require('./notImplemented');

/** Store repository contract. { id, ownerId, name, area, createdAt } */
class IStoreRepository {
  async findById(id) { throw notImplemented('IStoreRepository', 'findById'); }
  async findByOwnerId(ownerId) { throw notImplemented('IStoreRepository', 'findByOwnerId'); }
  async create(data) { throw notImplemented('IStoreRepository', 'create'); }
}

module.exports = IStoreRepository;
