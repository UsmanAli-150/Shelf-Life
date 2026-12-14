const notImplemented = require('./notImplemented');

/**
 * Reservation repository contract (written by Usman, implemented by Sania).
 *
 * A reservation is one cart line: stock held for a customer for 15 minutes.
 * {
 *   id, userId, productId, quantity,
 *   unitPrice,   // price locked in when the item was reserved
 *   status,      // 'active' | 'expired' | 'converted' (paid) | 'cancelled' (removed)
 *   expiresAt,   // Date: when the hold runs out
 *   createdAt,
 *   product      // the product (with store and category), included by the find methods
 * }
 */
class IReservationRepository {
  async create(data) { throw notImplemented('IReservationRepository', 'create'); }

  async findById(id) { throw notImplemented('IReservationRepository', 'findById'); }

  /** A customer's holds that have not run out yet (their cart). */
  async findActiveByUser(userId, now) { throw notImplemented('IReservationRepository', 'findActiveByUser'); }

  /** Same as findActiveByUser, but locks the rows (used by checkout). */
  async findActiveByUserForUpdate(userId, now) { throw notImplemented('IReservationRepository', 'findActiveByUserForUpdate'); }

  /** The customer's live hold on one product, if any. */
  async findActiveByUserAndProduct(userId, productId, now) { throw notImplemented('IReservationRepository', 'findActiveByUserAndProduct'); }

  async countActiveByUser(userId, now) { throw notImplemented('IReservationRepository', 'countActiveByUser'); }

  /**
   * Holds that are still 'active' but whose time has run out, locked so two
   * cleanup runs never release the same stock twice (FOR UPDATE SKIP LOCKED).
   */
  async findExpiredForUpdate(now, limit) { throw notImplemented('IReservationRepository', 'findExpiredForUpdate'); }

  /**
   * Holds that look expired, WITHOUT locking them. Cleanup uses this first to learn
   * which products to lock; it then locks each hold and checks it again.
   */
  async findExpiredCandidates(now, limit) { throw notImplemented('IReservationRepository', 'findExpiredCandidates'); }

  /** One hold, locked (FOR UPDATE). Always lock the product row BEFORE the hold row. */
  async findByIdForUpdate(id) { throw notImplemented('IReservationRepository', 'findByIdForUpdate'); }

  /**
   * Every hold still marked 'active' on one product (any customer), locked.
   * Used when the owner deletes a product. Lock the product row FIRST.
   */
  async findActiveByProductForUpdate(productId) { throw notImplemented('IReservationRepository', 'findActiveByProductForUpdate'); }

  async update(id, patch) { throw notImplemented('IReservationRepository', 'update'); }
}

module.exports = IReservationRepository;
