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

  /** Releases expired holds once and returns how many were released. */
  async runOnce() {
    return this.unitOfWork.run(async (repos) => {
      const expired = await repos.reservations.findExpiredForUpdate(this.now(), 100);
      for (const reservation of expired) {
        const product = await repos.products.findByIdForUpdate(reservation.productId);
        if (product) {
          await repos.products.update(product.id, { quantity: product.quantity + reservation.quantity });
        }
        await repos.reservations.update(reservation.id, { status: 'expired' });
      }
      return expired.length;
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
