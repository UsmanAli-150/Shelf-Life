const { buildTestApp, PRODUCTS } = require('../helpers/testData');

// Usman: checkout with the mock payment gateway
const USMAN = '00000000-0000-4000-8000-000000000003';

describe('CheckoutService', () => {
  test('turns the cart into a paid order and empties the cart', async () => {
    const { services, db } = buildTestApp();
    await services.reservations.reserve(USMAN, PRODUCTS.cake, 2);
    await services.reservations.reserve(USMAN, PRODUCTS.strawberries, 1);

    const order = await services.checkout.checkout(USMAN, { paymentMethod: 'card' });

    expect(order.total).toBe(800 * 2 + 240); // strawberries: 10 h left -> 40% off -> 240
    expect(order.paymentStatus).toBe('paid');
    expect(order.paymentReference).toMatch(/^MOCK-/);
    expect(order.pickupCode).toMatch(/^\d{4}$/);
    expect(order.items).toHaveLength(2);
    expect((await services.reservations.getCart(USMAN)).items).toHaveLength(0);
    expect(db.reservations.every((r) => r.status === 'converted')).toBe(true);
  });

  test('cash orders are paid at pickup', async () => {
    const { services } = buildTestApp();
    await services.reservations.reserve(USMAN, PRODUCTS.cake, 1);
    const order = await services.checkout.checkout(USMAN, { paymentMethod: 'cash' });
    expect(order.paymentStatus).toBe('pay_at_pickup');
  });

  test('an empty cart cannot be checked out', async () => {
    const { services } = buildTestApp();
    await expect(services.checkout.checkout(USMAN, { paymentMethod: 'card' })).rejects.toThrow('cart is empty');
  });

  test('holds that ran out are not charged', async () => {
    const { services, now } = buildTestApp();
    await services.reservations.reserve(USMAN, PRODUCTS.cake, 1);
    now.advance(16);
    await expect(services.checkout.checkout(USMAN, { paymentMethod: 'card' })).rejects.toThrow('run out');
  });

  test('rejects an unknown payment method', async () => {
    const { services } = buildTestApp();
    await services.reservations.reserve(USMAN, PRODUCTS.cake, 1);
    await expect(services.checkout.checkout(USMAN, { paymentMethod: 'bitcoin' })).rejects.toThrow('payment method');
  });
});
