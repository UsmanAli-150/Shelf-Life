const notImplemented = require('./notImplemented');

/**
 * Order repository contract.
 * Order: { id, code, userId, total, paymentMethod, paymentStatus, status, pickupCode, createdAt, items }
 * Item:  { id, orderId, storeId, productId, mysteryBoxId, name, quantity, unitPrice, weightGrams }
 */
class IOrderRepository {
  /** Saves the order and its items together and returns the order with items. */
  async create(order, items) { throw notImplemented('IOrderRepository', 'create'); }
  async listByUser(userId) { throw notImplemented('IOrderRepository', 'listByUser'); }
  async findByIdForUser(id, userId) { throw notImplemented('IOrderRepository', 'findByIdForUser'); }
  /** Order lines that belong to one store, newest first (for the owner). */
  async listItemsByStore(storeId, limit) { throw notImplemented('IOrderRepository', 'listItemsByStore'); }
  /** Totals for one store: { ordersCount, itemsSold, moneyRecovered, foodSavedGrams } */
  async getStoreStats(storeId) { throw notImplemented('IOrderRepository', 'getStoreStats'); }
  /** One row per day for the last `days` days: { date: 'YYYY-MM-DD', revenue, foodSavedGrams } */
  async getStoreDailyRevenue(storeId, days, now) { throw notImplemented('IOrderRepository', 'getStoreDailyRevenue'); }
}

module.exports = IOrderRepository;
