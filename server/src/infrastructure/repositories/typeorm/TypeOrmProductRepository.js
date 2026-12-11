const IProductRepository = require('../../../application/ports/IProductRepository');
const { isUuid } = require('../../../domain/ids');

/** PostgreSQL implementation of IProductRepository (Sania). */
class TypeOrmProductRepository extends IProductRepository {
  constructor(manager) {
    super();
    this.manager = manager;
  }

  query() {
    return this.manager
      .createQueryBuilder('Product', 'p')
      .innerJoinAndSelect('p.store', 's')
      .innerJoinAndSelect('p.category', 'c');
  }

  async listAvailable({ search, categorySlug, now = new Date() } = {}) {
    const qb = this.query()
      .where('p.is_active = true')
      .andWhere('p.quantity > 0')
      .andWhere('p.expires_at > :now', { now });

    if (search) {
      qb.andWhere('(p.name ILIKE :term OR s.name ILIKE :term)', { term: `%${search.trim()}%` });
    }
    if (categorySlug && categorySlug !== 'all') {
      qb.andWhere('c.slug = :slug', { slug: categorySlug });
    }
    return qb.orderBy('p.expires_at', 'ASC').getMany();
  }

  async findById(id) {
    if (!isUuid(id)) return null;
    return this.query().where('p.id = :id', { id }).getOne();
  }

  async findByIdForUpdate(id) {
    if (!isUuid(id)) return null;
    // SELECT ... FOR UPDATE OF p: other transactions wait here until we commit,
    // so two customers can never take the same last item.
    return this.query()
      .where('p.id = :id', { id })
      .setLock('pessimistic_write', undefined, ['p'])
      .getOne();
  }

  async listByStore(storeId) {
    return this.query()
      .where('p.store_id = :storeId', { storeId })
      .andWhere('p.is_active = true')
      .orderBy('p.expires_at', 'ASC')
      .getMany();
  }

  async create(data) {
    const saved = await this.manager.save('Product', this.manager.create('Product', data));
    return this.findById(saved.id);
  }

  async update(id, patch) {
    await this.manager.update('Product', { id }, patch);
    return this.findById(id);
  }
}

module.exports = TypeOrmProductRepository;
