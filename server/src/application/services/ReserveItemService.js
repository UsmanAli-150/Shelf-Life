const { calculateCurrentPrice } = require('../../domain/pricing');
const { badRequest, notFound } = require('../../domain/errors');
const { toProductView } = require('./productView');

const HOLD_MINUTES = 15;
const MAX_UNITS_PER_PRODUCT = 5;
const MAX_ACTIVE_HOLDS = 10;

/**
 * "Add to cart" = reserve the stock for 15 minutes (Usman).
 *
 * Every change runs inside one transaction and locks the product row first
 * (SELECT ... FOR UPDATE), so two customers can never reserve the same last item.
 *
 * LOCK ORDER (the same in reserve, release, cleanup, checkout and the owner's edit/delete, so they can never deadlock):
 *   1. product rows, always in ascending id order
 *   2. then reservation rows
 * After taking a lock, always read the row again: it may have changed while we waited.
 */
class ReserveItemService {
  constructor({ unitOfWork, repos, now = () => new Date() }) {
    this.unitOfWork = unitOfWork;
    this.repos = repos;
    this.now = now;
  }

  async reserve(userId, productId, quantity = 1) {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_UNITS_PER_PRODUCT) {
      throw badRequest(`Quantity must be between 1 and ${MAX_UNITS_PER_PRODUCT}.`);
    }

    return this.unitOfWork.run(async (repos) => {
      const now = this.now();
      const product = await repos.products.findByIdForUpdate(productId); // row locked from here
      if (!product || !product.isActive) throw notFound('Product not found.');

      const current = calculateCurrentPrice(product.originalPrice, product.expiresAt, now);
      if (!current) throw badRequest('Sorry, this product has expired.');
      if (product.quantity < quantity) {
        throw badRequest(product.quantity === 0 ? 'Sorry, this product is sold out.' : `Only ${product.quantity} left.`);
      }

      // A hold lasts 15 minutes, but never longer than the food itself: an item that expires
      // while it sits in a cart simply drops out of the cart (and cannot be paid for).
      const expiresAt = new Date(Math.min(now.getTime() + HOLD_MINUTES * 60 * 1000, new Date(product.expiresAt).getTime()));
      let existing = await repos.reservations.findActiveByUserAndProduct(userId, productId, now);
      if (existing) {
        // Lock the hold too (product first, hold second) and make sure checkout has not just paid for it.
        const locked = await repos.reservations.findByIdForUpdate(existing.id);
        existing = locked && locked.status === 'active' && new Date(locked.expiresAt) > now ? locked : null;
      }
      let reservation;

      if (existing) {
        const total = existing.quantity + quantity;
        if (total > MAX_UNITS_PER_PRODUCT) throw badRequest(`You can hold at most ${MAX_UNITS_PER_PRODUCT} of one product.`);
        // Keep the ORIGINAL end time. Extending it would let a customer keep stock forever
        // by adding one more unit every 14 minutes.
        reservation = await repos.reservations.update(existing.id, { quantity: total });
      } else {
        const active = await repos.reservations.countActiveByUser(userId, now);
        if (active >= MAX_ACTIVE_HOLDS) throw badRequest(`Your cart is full (${MAX_ACTIVE_HOLDS} items).`);
        reservation = await repos.reservations.create({
          userId,
          productId,
          quantity,
          unitPrice: current.price, // price is locked in for the 15 minutes
          status: 'active',
          expiresAt,
        });
      }

      await repos.products.update(product.id, { quantity: product.quantity - quantity });
      return this.toCartLine(reservation, now);
    });
  }

  /** Remove a cart line and put the stock back on the shelf. */
  async release(userId, reservationId) {
    return this.unitOfWork.run(async (repos) => {
      // 1. A first look (no lock) only tells us which product the hold belongs to.
      const first = await repos.reservations.findById(reservationId);
      if (!first || first.userId !== userId || first.status !== 'active') {
        throw notFound('This item is no longer in your cart.');
      }
      // 2. Lock in the app-wide order: product first, then the hold.
      const product = await repos.products.findByIdForUpdate(first.productId);
      const reservation = await repos.reservations.findByIdForUpdate(reservationId);
      // 3. Check again: cleanup, checkout or a second click may have handled it while we waited.
      //    Without this, the stock could be put back on the shelf twice.
      if (!reservation || reservation.userId !== userId || reservation.status !== 'active') {
        throw notFound('This item is no longer in your cart.');
      }
      if (product) await repos.products.update(product.id, { quantity: product.quantity + reservation.quantity });
      await repos.reservations.update(reservation.id, { status: 'cancelled' });
    });
  }

  async getCart(userId) {
    const now = this.now();
    const lines = (await this.repos.reservations.findActiveByUser(userId, now)).map((r) => this.toCartLine(r, now));
    const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    const fullPrice = lines.reduce((sum, line) => sum + line.product.originalPrice * line.quantity, 0);
    return { items: lines, itemCount: lines.reduce((n, l) => n + l.quantity, 0), subtotal, savings: fullPrice - subtotal };
  }

  toCartLine(reservation, now) {
    return {
      reservationId: reservation.id,
      quantity: reservation.quantity,
      unitPrice: reservation.unitPrice,
      lineTotal: reservation.unitPrice * reservation.quantity,
      expiresAt: new Date(reservation.expiresAt).toISOString(),
      product: toProductView(reservation.product, now),
    };
  }
}

module.exports = { ReserveItemService, HOLD_MINUTES, MAX_UNITS_PER_PRODUCT, MAX_ACTIVE_HOLDS };
