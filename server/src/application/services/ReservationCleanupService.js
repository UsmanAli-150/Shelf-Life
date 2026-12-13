/**
 * Expired-reservation cleanup (Usman).
 *
 * Every minute it finds holds whose 15 minutes have run out, marks them
 * "expired" and puts their stock back on the shelf.
 */
class ReservationCleanupService {
  constructor({ unitOfWork, now = () => new Date(), logger = console }) {
    this.unitOfWork = unitOfWork;
    this.now = now;
    this.logger = logger;
    this.timer = null;
  }

  /**
   * Releases expired holds once and returns how many were released.
   *
   * Lock order is the same as in ReserveItemService: products first (ascending id),
   * then each hold. Every hold is read again after it is locked, because checkout or
   * a customer removing it may have handled it first, and the stock must go back once only.
   */
  async runOnce() {
    return this.unitOfWork.run(async (repos) => {
      const now = this.now();
      const candidates = await repos.reservations.findExpiredCandidates(now, 100);
      if (candidates.length === 0) return 0;

      const productIds = [...new Set(candidates.map((r) => r.productId))].sort();
      for (const productId of productIds) await repos.products.findByIdForUpdate(productId);

      const ordered = [...candidates].sort((x, y) => (x.productId === y.productId ? (x.id < y.id ? -1 : 1) : x.productId < y.productId ? -1 : 1));
      let released = 0;
      for (const candidate of ordered) {
        const reservation = await repos.reservations.findByIdForUpdate(candidate.id);
        if (!reservation || reservation.status !== 'active' || new Date(reservation.expiresAt) > now) continue;
        const product = await repos.products.findByIdForUpdate(reservation.productId);
        if (product) await repos.products.update(product.id, { quantity: product.quantity + reservation.quantity });
        await repos.reservations.update(reservation.id, { status: 'expired' });
        released += 1;
      }
      return released;
    });
  }

  start(intervalSeconds = 60) {
    this.stop();
    this.timer = setInterval(() => {
      this.runOnce()
        .then((count) => count > 0 && this.logger.log(`Released ${count} expired reservation(s).`))
        .catch((error) => this.logger.error('Reservation cleanup failed:', error.message));
    }, intervalSeconds * 1000);
    this.timer.unref();
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
}

module.exports = ReservationCleanupService;
