const notImplemented = require('./notImplemented');

/** Category repository contract. { id, name, slug } */
class ICategoryRepository {
  async list() { throw notImplemented('ICategoryRepository', 'list'); }
  async findById(id) { throw notImplemented('ICategoryRepository', 'findById'); }
}

module.exports = ICategoryRepository;
