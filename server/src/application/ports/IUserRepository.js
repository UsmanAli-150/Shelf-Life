const notImplemented = require('./notImplemented');

/**
 * User repository contract.
 * { id, name, email, passwordHash, role: 'customer' | 'storeOwner', createdAt }
 */
class IUserRepository {
  async findById(id) { throw notImplemented('IUserRepository', 'findById'); }
  async findByEmail(email) { throw notImplemented('IUserRepository', 'findByEmail'); }
  async create(data) { throw notImplemented('IUserRepository', 'create'); }
}

module.exports = IUserRepository;
