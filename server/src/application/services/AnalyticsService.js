const { toProductView } = require('./productView');

const DAY = 24 * 60 * 60 * 1000;

/** Numbers for the store owner's dashboard and Impact Analytics tab. */
class AnalyticsService {
  constructor({ repos, now = () => new Date() }) {
    this.repos = repos;
    this.now = now;
  }

  async forStore(storeId) {
    const now = this.now();
    const [products, boxes, stats, daily] = await Promise.all([
      this.repos.products.listByStore(storeId),
      this.repos.boxes.listByStore(storeId),
      this.repos.orders.getStoreStats(storeId),
      this.repos.orders.getStoreDailyRevenue(storeId, 7, now),
    ]);

    const live = products.filter((p) => new Date(p.expiresAt) > now);
    const expiringSoon = live.filter((p) => new Date(p.expiresAt) - now <= DAY && p.quantity > 0);

    return {
      totalProducts: products.length,
      liveProducts: live.filter((p) => p.quantity > 0).length,
      soldOutProducts: products.filter((p) => p.quantity === 0).length,
      expiredProducts: products.length - live.length,
      totalStock: live.reduce((sum, p) => sum + p.quantity, 0),
      activeBoxes: boxes.filter((b) => b.status === 'available' && new Date(b.expiresAt) > now).length,
      expiredBoxes: boxes.filter((b) => b.status === 'available' && new Date(b.expiresAt) <= now).length,
      boxesSold: boxes.filter((b) => b.status === 'sold').length,
      ordersCount: stats.ordersCount,
      itemsSold: stats.itemsSold,
      moneyRecovered: stats.moneyRecovered,
      foodSavedKg: Math.round(stats.foodSavedGrams / 100) / 10,
      co2SavedKg: Math.round((stats.foodSavedGrams / 1000) * 2.5 * 10) / 10, // about 2.5 kg CO2e per kg of food
      daily: daily.map((d) => ({ date: d.date, revenue: d.revenue, foodSavedKg: Math.round(d.foodSavedGrams / 100) / 10 })),
      expiringSoon: expiringSoon.map((p) => toProductView(p, now)),
    };
  }
}

module.exports = AnalyticsService;
