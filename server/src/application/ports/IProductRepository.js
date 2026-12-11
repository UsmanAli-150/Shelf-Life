const notImplemented = require('./notImplemented');

/**
 * Product repository contract (written by Usman, implemented by Sania).
 *
 * A product object looks like:
 * {
 *   id, storeId, categoryId, name, description, imageUrl,
 *   originalPrice,   // full price in rupees (integer)
 *   quantity,        // units still on the shelf (not reserved, not sold)
 *   weightGrams,     // used for "food saved" analytics
 *   expiresAt,       // Date
 *   isActive,        // false once the owner deletes it
 *   createdAt,
 *   store:    { id, name, area }      (included by list/find methods)
 *   category: { id, name, slug }      (included by list/find methods)
 * }
 *
 * Services and routes depend on this interface only, never on TypeORM directly.
 */
class IProductRepository {
  /** Products customers can buy right now: active, in stock, not expired. */
  async listAvailable({ search, categorySlug, now }) { throw notImplemented('IProductRepository', 'listAvailable'); }

  async findById(id) { throw notImplemented('IProductRepository', 'findById'); }

  /** Same as findById, but locks the row until the transaction ends (SELECT ... FOR UPDATE). */
  async findByIdForUpdate(id) { throw notImplemented('IProductRepository', 'findByIdForUpdate'); }

  /** All of one store's products (for the owner's inventory). */
  async listByStore(storeId) { throw notImplemented('IProductRepository', 'listByStore'); }

  async create(data) { throw notImplemented('IProductRepository', 'create'); }

  /** Changes only the given fields and returns the updated product. */
  async update(id, patch) { throw notImplemented('IProductRepository', 'update'); }
}

module.exports = IProductRepository;
