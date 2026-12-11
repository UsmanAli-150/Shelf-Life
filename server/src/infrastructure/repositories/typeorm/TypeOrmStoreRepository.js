const IStoreRepository = require('../../../application/ports/IStoreRepository');
const { isUuid } = require('../../../domain/ids');

class TypeOrmStoreRepository extends IStoreRepository {
  constructor(manager) {
    super();
    this.manager = manager;
  }

  async findById(id) {
    if (!isUuid(id)) return null;
    return this.manager.findOne('Store', { where: { id } });
  }

  async findByOwnerId(ownerId) {
    if (!isUuid(ownerId)) return null;
    return this.manager.findOne('Store', { where: { ownerId } });
  }

  async create(data) {
    return this.manager.save('Store', this.manager.create('Store', data));
  }
}

module.exports = TypeOrmStoreRepository;
