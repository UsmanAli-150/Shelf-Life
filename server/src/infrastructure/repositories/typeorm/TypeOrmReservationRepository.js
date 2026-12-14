const IReservationRepository = require('../../../application/ports/IReservationRepository');
const { isUuid } = require('../../../domain/ids');

/** PostgreSQL implementation of IReservationRepository (Sania). */
class TypeOrmReservationRepository extends IReservationRepository {
  constructor(manager) {
    super();
    this.manager = manager;
  }

  query() {
    return this.manager
      .createQueryBuilder('Reservation', 'r')
      .innerJoinAndSelect('r.product', 'p')
      .innerJoinAndSelect('p.store', 's')
      .innerJoinAndSelect('p.category', 'c');
  }

  activeFor(userId, now) {
    return this.query()
      .where('r.user_id = :userId', { userId })
      .andWhere("r.status = 'active'")
      .andWhere('r.expires_at > :now', { now });
  }

  async create(data) {
    const saved = await this.manager.save('Reservation', this.manager.create('Reservation', data));
    return this.findById(saved.id);
  }

  async findById(id) {
    if (!isUuid(id)) return null;
    return this.query().where('r.id = :id', { id }).getOne();
  }

  async findActiveByUser(userId, now = new Date()) {
    return this.activeFor(userId, now).orderBy('r.created_at', 'ASC').getMany();
  }

  async findActiveByUserForUpdate(userId, now = new Date()) {
    return this.activeFor(userId, now)
      .orderBy('r.created_at', 'ASC')
      .setLock('pessimistic_write', undefined, ['r'])
      .getMany();
  }

  async findActiveByUserAndProduct(userId, productId, now = new Date()) {
    return this.activeFor(userId, now).andWhere('r.product_id = :productId', { productId }).getOne();
  }

  async countActiveByUser(userId, now = new Date()) {
    return this.manager
      .createQueryBuilder('Reservation', 'r')
      .where('r.user_id = :userId', { userId })
      .andWhere("r.status = 'active'")
      .andWhere('r.expires_at > :now', { now })
      .getCount();
  }

  async findExpiredForUpdate(now = new Date(), limit = 100) {
    // SKIP LOCKED: if another cleanup run already holds a row, skip it instead of waiting.
    return this.manager
      .createQueryBuilder('Reservation', 'r')
      .where("r.status = 'active'")
      .andWhere('r.expires_at <= :now', { now })
      .orderBy('r.expires_at', 'ASC')
      .limit(limit)
      .setLock('pessimistic_write')
      .setOnLocked('skip_locked')
      .getMany();
  }

  async findExpiredCandidates(now = new Date(), limit = 100) {
    // A plain read: nothing is locked here, so it can never take part in a lock cycle.
    return this.manager
      .createQueryBuilder('Reservation', 'r')
      .where("r.status = 'active'")
      .andWhere('r.expires_at <= :now', { now })
      .orderBy('r.expires_at', 'ASC')
      .limit(limit)
      .getMany();
  }

  async findByIdForUpdate(id) {
    if (!isUuid(id)) return null;
    return this.query().where('r.id = :id', { id }).setLock('pessimistic_write', undefined, ['r']).getOne();
  }

  async findActiveByProductForUpdate(productId) {
    if (!isUuid(productId)) return [];
    return this.query()
      .where('r.product_id = :productId', { productId })
      .andWhere("r.status = 'active'")
      .orderBy('r.id', 'ASC')
      .setLock('pessimistic_write', undefined, ['r'])
      .getMany();
  }

  async update(id, patch) {
    await this.manager.update('Reservation', { id }, patch);
    return this.findById(id);
  }
}

module.exports = TypeOrmReservationRepository;
