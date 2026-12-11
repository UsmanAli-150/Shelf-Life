const { buildTestApp, PRODUCTS } = require('../helpers/testData');

// Usman: releasing expired holds
const USMAN = '00000000-0000-4000-8000-000000000003';

describe('ReservationCleanupService', () => {
  test('releases holds older than 15 minutes and returns their stock', async () => {
    const { services, db, now } = buildTestApp();
    await services.reservations.reserve(USMAN, PRODUCTS.cake, 3);
    expect(db.products.find((p) => p.id === PRODUCTS.cake).quantity).toBe(2);

    now.advance(15);
    expect(await services.cleanup.runOnce()).toBe(1);
    expect(db.products.find((p) => p.id === PRODUCTS.cake).quantity).toBe(5);
    expect(db.reservations[0].status).toBe('expired');
  });

  test('leaves holds that still have time', async () => {
    const { services, now } = buildTestApp();
    await services.reservations.reserve(USMAN, PRODUCTS.cake, 1);
    now.advance(14);
    expect(await services.cleanup.runOnce()).toBe(0);
  });

  test('never releases the same hold twice', async () => {
    const { services, db, now } = buildTestApp();
    await services.reservations.reserve(USMAN, PRODUCTS.cake, 2);
    now.advance(20);
    await Promise.all([services.cleanup.runOnce(), services.cleanup.runOnce()]);
    expect(db.products.find((p) => p.id === PRODUCTS.cake).quantity).toBe(5);
  });
});
