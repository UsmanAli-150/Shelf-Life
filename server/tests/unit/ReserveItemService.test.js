const { buildTestApp, PRODUCTS } = require('../helpers/testData');

// Usman: reserving stock for 15 minutes
const USMAN = '00000000-0000-4000-8000-000000000003';
const SANIA = '00000000-0000-4000-8000-000000000004';

describe('ReserveItemService', () => {
  test('reserving takes the stock off the shelf and locks in today\'s price', async () => {
    const { services, db } = buildTestApp();
    const line = await services.reservations.reserve(USMAN, PRODUCTS.cake, 2);
    expect(line.quantity).toBe(2);
    expect(line.unitPrice).toBe(800); // 30 h left -> 20% off
    expect(db.products.find((p) => p.id === PRODUCTS.cake).quantity).toBe(3);
  });

  test('the hold lasts 15 minutes', async () => {
    const { services, now } = buildTestApp();
    const line = await services.reservations.reserve(USMAN, PRODUCTS.cake, 1);
    expect(new Date(line.expiresAt) - now()).toBe(15 * 60 * 1000);
  });

  test('two customers cannot both get the last item', async () => {
    const { services } = buildTestApp();
    const results = await Promise.allSettled([
      services.reservations.reserve(USMAN, PRODUCTS.bread, 1),
      services.reservations.reserve(SANIA, PRODUCTS.bread, 1),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.find((r) => r.status === 'rejected').reason.message).toMatch(/sold out/);
  });

  test('reserving the same product again adds to the same cart line', async () => {
    const { services } = buildTestApp();
    await services.reservations.reserve(USMAN, PRODUCTS.cake, 1);
    const line = await services.reservations.reserve(USMAN, PRODUCTS.cake, 2);
    expect(line.quantity).toBe(3);
    expect((await services.reservations.getCart(USMAN)).items).toHaveLength(1);
  });

  test('refuses expired products and silly quantities', async () => {
    const { services } = buildTestApp();
    await expect(services.reservations.reserve(USMAN, PRODUCTS.oldMuffins, 1)).rejects.toThrow('expired');
    await expect(services.reservations.reserve(USMAN, PRODUCTS.cake, 0)).rejects.toThrow('between 1 and 5');
    await expect(services.reservations.reserve(USMAN, PRODUCTS.cake, 6)).rejects.toThrow('between 1 and 5');
  });

  test('releasing a hold puts the stock back', async () => {
    const { services, db } = buildTestApp();
    const line = await services.reservations.reserve(USMAN, PRODUCTS.cake, 2);
    await services.reservations.release(USMAN, line.reservationId);
    expect(db.products.find((p) => p.id === PRODUCTS.cake).quantity).toBe(5);
    expect((await services.reservations.getCart(USMAN)).items).toHaveLength(0);
  });

  test('a customer cannot remove someone else\'s hold', async () => {
    const { services } = buildTestApp();
    const line = await services.reservations.reserve(USMAN, PRODUCTS.cake, 1);
    await expect(services.reservations.release(SANIA, line.reservationId)).rejects.toThrow('no longer in your cart');
  });

  test('the cart shows the subtotal and the money saved', async () => {
    const { services } = buildTestApp();
    await services.reservations.reserve(USMAN, PRODUCTS.cake, 2);
    const cart = await services.reservations.getCart(USMAN);
    expect(cart).toMatchObject({ itemCount: 2, subtotal: 1600, savings: 400 });
  });
});
