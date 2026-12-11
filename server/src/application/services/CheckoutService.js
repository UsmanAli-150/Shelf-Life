const { badRequest } = require('../../domain/errors');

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

    return this.unitOfWork.run(async (repos) => {
      const now = this.now();
      const holds = await repos.reservations.findActiveByUserForUpdate(userId, now);
      if (holds.length === 0) {
        throw badRequest('Your cart is empty or your holds have run out. Please add the items again.');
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
