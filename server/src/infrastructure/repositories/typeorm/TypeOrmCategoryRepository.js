const ICategoryRepository = require('../../../application/ports/ICategoryRepository');

class TypeOrmCategoryRepository extends ICategoryRepository {
  constructor(manager) {
    super();
    this.manager = manager;
  }

  async list() {
    return this.manager.find('Category', { order: { id: 'ASC' } });
  }

  async findById(id) {
    if (!Number.isInteger(Number(id))) return null;
    return this.manager.findOne('Category', { where: { id: Number(id) } });
  }
}

module.exports = TypeOrmCategoryRepository;
