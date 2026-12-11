const IUserRepository = require('../../../application/ports/IUserRepository');
const { isUuid } = require('../../../domain/ids');

class TypeOrmUserRepository extends IUserRepository {
  constructor(manager) {
    super();
    this.manager = manager;
  }

  async findById(id) {
    if (!isUuid(id)) return null;
    return this.manager.findOne('User', { where: { id } });
  }

  async findByEmail(email) {
    return this.manager.findOne('User', { where: { email: String(email).trim().toLowerCase() } });
  }

  async create(data) {
    return this.manager.save('User', this.manager.create('User', data));
  }
}

module.exports = TypeOrmUserRepository;
