const { badRequest, conflict } = require('../../domain/errors');

const PAYMENT_METHODS = ['card', 'jazzcash', 'easypaisa', 'cash'];

const pickupCode = () => String(Math.floor(1000 + Math.random() * 9000));

/**
 * Turns the customer's cart (their active holds) into one order (Usman).
 * Payment goes through the mock payment gateway.
 */
class CheckoutService {
  constructor({ unitOfWork, paymentGateway, now = () => new Date() }) {
    this.unitOfWork = unitOfWork;
    this.paymentGateway = paymentGateway;
    this.now = now;
  }

  async checkout(userId, { paymentMethod } = {}) {
    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      throw badRequest(`Choose a payment method: ${PAYMENT_METHODS.join(', ')}.`);
    }

    const emptyCart = () => badRequest('Your cart is empty or your holds have run out. Please add the items again.');

    return this.unitOfWork.run(async (repos) => {
      const now = this.now();
      // LOCK ORDER (the same as reserve, remove, cleanup and the owner's edit/delete, so they cannot deadlock):
      //   1. the product rows, in ascending id order   2. then the holds.
      // A first look without locks tells us which products to lock.
      const seen = await repos.reservations.findActiveByUser(userId, now);
      if (seen.length === 0) throw emptyCart();
      const productIds = [...new Set(seen.map((r) => r.productId))].sort();
      for (const productId of productIds) await repos.products.findByIdForUpdate(productId);

      const holds = await repos.reservations.findActiveByUserForUpdate(userId, now);
      if (holds.length === 0) throw emptyCart();
      if (holds.some((r) => !productIds.includes(r.productId))) {
        throw conflict('Your cart changed while you were paying. Please check it and try again.');
      }

      // Safety check: the owner may have deleted a product, or it may have expired, after it was reserved
      const notSellable = holds.filter((r) => !r.product || !r.product.isActive || new Date(r.product.expiresAt) <= now);
      if (notSellable.length > 0) {
        const names = notSellable.map((r) => (r.product ? r.product.name : 'An item')).join(', ');
        throw conflict(`${names} can no longer be bought. Please remove it from your cart and try again.`);
      }

      const total = holds.reduce((sum, r) => sum + r.unitPrice * r.quantity, 0);
      const payment = await this.paymentGateway.charge({ amount: total, method: paymentMethod });

      const order = await repos.orders.create(
        {
          userId,
          total,
          paymentMethod,
          paymentStatus: payment.status,
          paymentReference: payment.reference,
          status: 'confirmed',
          pickupCode: pickupCode(),
        },
        holds.map((r) => ({
          storeId: r.product.storeId,
          productId: r.productId,
          name: r.product.name,
          quantity: r.quantity,
          unitPrice: r.unitPrice,
          weightGrams: r.product.weightGrams,
        })),
      );

      // The stock was already taken off the shelf when the items were reserved.
      for (const r of holds) {
        await repos.reservations.update(r.id, { status: 'converted' });
      }
      return order;
    });
  }
}

module.exports = { CheckoutService, PAYMENT_METHODS, pickupCode };
