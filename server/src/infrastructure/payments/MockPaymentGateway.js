const crypto = require('crypto');

/**
 * Mock payment provider (Usman). It approves every payment and returns a
 * reference number. No card details are ever collected.
 * Cash orders are not charged now; they are paid at the pickup counter.
 */
class MockPaymentGateway {
  async charge({ amount, method }) {
    if (method === 'cash') {
      return { status: 'pay_at_pickup', reference: null };
    }
    return { status: 'paid', reference: `MOCK-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, amount };
  }
}

module.exports = MockPaymentGateway;
