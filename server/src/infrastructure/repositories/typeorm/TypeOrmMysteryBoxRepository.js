const IMysteryBoxRepository = require('../../../application/ports/IMysteryBoxRepository');
const { isUuid } = require('../../../domain/ids');

/** PostgreSQL implementation of IMysteryBoxRepository (Sania). */
class TypeOrmMysteryBoxRepository extends IMysteryBoxRepository {
  constructor(manager) {
    super();
    this.manager = manager;
  }

  query() {
    return this.manager.createQueryBuilder('MysteryBox', 'b').innerJoinAndSelect('b.store', 's');
  }

  async listAvailable(now = new Date()) {
    return this.query()
      .where("b.status = 'available'")
      .andWhere('b.expires_at > :now', { now })
      .orderBy('b.created_at', 'DESC')
      .getMany();
  }

  async listByStore(storeId) {
    return this.query().where('b.store_id = :storeId', { storeId }).orderBy('b.created_at', 'DESC').getMany();
  }

  async findById(id) {
    if (!isUuid(id)) return null;
    return this.query().where('b.id = :id', { id }).getOne();
  }

  async findByIdForUpdate(id) {
    if (!isUuid(id)) return null;
    return this.query().where('b.id = :id', { id }).setLock('pessimistic_write', undefined, ['b']).getOne();
  }

  async create(data) {
    const saved = await this.manager.save('MysteryBox', this.manager.create('MysteryBox', data));
    return this.findById(saved.id);
  }

  async update(id, patch) {
    await this.manager.update('MysteryBox', { id }, patch);
    return this.findById(id);
  }

  async delete(id) {
    await this.manager.delete('MysteryBox', { id });
  }
}

module.exports = TypeOrmMysteryBoxRepository;
