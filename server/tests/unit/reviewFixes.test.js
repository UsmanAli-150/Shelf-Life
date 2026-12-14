const { buildTestApp, PRODUCTS } = require('../helpers/testData');
const { generateMysteryBox } = require('../../src/domain/mysteryBox');

// Tests for the fixes in the code review: box duplicates, registration, expiry checks, release/cleanup.
const USMAN = '00000000-0000-4000-8000-000000000003';
const HOUR = 60 * 60 * 1000;

describe('Mystery Box: the same product on two lines', () => {
  test('the lines are merged and the stock goes down by the real total', async () => {
    const { services, db, ids } = buildTestApp();
    const box = await services.boxes.create(ids.storeId, {
      title: 'Cake box',
      items: [{ productId: PRODUCTS.cake, quantity: 2 }, { productId: PRODUCTS.cake, quantity: 2 }],
    });
    expect(box.itemCount).toBe(4);
    expect(box.items).toHaveLength(1);
    expect(db.products.find((p) => p.id === PRODUCTS.cake).quantity).toBe(1); // 5 - 4
  });

  test('a merged total above the stock is refused and nothing changes', async () => {
    const { services, db, ids } = buildTestApp();
    await expect(
      services.boxes.create(ids.storeId, {
        title: 'Too many',
        items: [{ productId: PRODUCTS.cake, quantity: 3 }, { productId: PRODUCTS.cake, quantity: 3 }],
      }),
    ).rejects.toMatchObject({ status: 400 });
    expect(db.products.find((p) => p.id === PRODUCTS.cake).quantity).toBe(5);
    expect(db.boxes).toHaveLength(0);
  });

  test('the domain function itself refuses duplicate products', () => {
    const product = { id: 'p1', storeId: 's1', name: 'Cake', quantity: 10, originalPrice: 100, expiresAt: new Date(Date.now() + 5 * HOUR) };
    expect(() => generateMysteryBox([{ product, quantity: 1 }, { product, quantity: 1 }])).toThrow(/only once/);
  });

  test('bad lines are refused with a 400', async () => {
    const { services, ids } = buildTestApp();
    for (const items of [[{ productId: PRODUCTS.cake, quantity: 1.5 }], [{ productId: PRODUCTS.cake }], [null]]) {
      await expect(services.boxes.create(ids.storeId, { title: 'x', items })).rejects.toMatchObject({ status: 400 });
    }
  });
});

describe('Registration is all-or-nothing', () => {
  const owner = { name: 'New Owner', email: 'new@owner.com', password: 'secret123', role: 'storeOwner', storeName: 'New Shop', area: 'Jinnah Colony' };

  test('if the store cannot be saved, the user is not saved either', async () => {
    const { services, repos, db } = buildTestApp();
    repos.stores.create = async () => { throw new Error('store failed'); };
    await expect(services.users.registerUser(owner)).rejects.toThrow('store failed');
    expect(db.users.find((u) => u.email === owner.email)).toBeUndefined();
  });

  test('two sign-ups with the same email at once: one wins, one gets a conflict', async () => {
    const { services, db } = buildTestApp();
    const results = await Promise.allSettled([services.users.registerUser(owner), services.users.registerUser(owner)]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.find((r) => r.status === 'rejected').reason).toMatchObject({ status: 409 });
    expect(db.users.filter((u) => u.email === owner.email)).toHaveLength(1);
  });

  test('values longer than the database columns give a 400, not a server error', async () => {
    const { services } = buildTestApp();
    await expect(services.users.registerUser({ ...owner, name: 'x'.repeat(81) })).rejects.toMatchObject({ status: 400 });
    await expect(services.users.registerUser({ ...owner, storeName: 'x'.repeat(101) })).rejects.toMatchObject({ status: 400 });
    await expect(services.users.registerUser({ ...owner, password: 'x'.repeat(73) })).rejects.toMatchObject({ status: 400 });
  });
});

describe('Product updates check the expiry date', () => {
  const update = (ctx, expiresAt) => ctx.services.inventory.update(ctx.ids.storeId, PRODUCTS.cake, { expiresAt });

  test('refuses past dates, null, nonsense and dates too far away', async () => {
    const ctx = buildTestApp();
    const t = ctx.now().getTime();
    for (const bad of [new Date(t - HOUR).toISOString(), null, '', 'not a date', new Date(t + 40 * 24 * HOUR).toISOString()]) {
      await expect(update(ctx, bad)).rejects.toMatchObject({ status: 400 });
    }
  });

  test('an expired product can still get a new price when its expiry is left unchanged', async () => {
    const ctx = buildTestApp();
    const muffins = ctx.db.products.find((p) => p.id === PRODUCTS.oldMuffins);
    // the edit form sends the old expiry back, rounded to the minute
    const sameMinute = new Date(Math.floor(new Date(muffins.expiresAt).getTime() / 60000) * 60000).toISOString();
    const product = await ctx.services.inventory.update(ctx.ids.storeId, PRODUCTS.oldMuffins, { originalPrice: 250, expiresAt: sameMinute });
    expect(product.originalPrice).toBe(250);
  });

  test('but moving an expired product to another past date is still refused', async () => {
    const ctx = buildTestApp();
    const earlier = new Date(ctx.now().getTime() - 5 * HOUR).toISOString();
    await expect(ctx.services.inventory.update(ctx.ids.storeId, PRODUCTS.oldMuffins, { expiresAt: earlier })).rejects.toMatchObject({ status: 400 });
  });

  test('accepts a date in the next 30 days', async () => {
    const ctx = buildTestApp();
    const good = new Date(ctx.now().getTime() + 5 * HOUR).toISOString();
    const product = await update(ctx, good);
    expect(new Date(product.expiresAt).toISOString()).toBe(good);
  });
});

describe('Releasing a hold never puts stock back twice', () => {
  test('removing a hold that cleanup already released is refused and the stock stays right', async () => {
    const { services, db, now } = buildTestApp();
    const line = await services.reservations.reserve(USMAN, PRODUCTS.cake, 3);
    now.advance(16);
    await services.cleanup.runOnce();
    await expect(services.reservations.release(USMAN, line.reservationId)).rejects.toMatchObject({ status: 404 });
    expect(db.products.find((p) => p.id === PRODUCTS.cake).quantity).toBe(5);
  });

  test('removing the same hold twice at once restores the stock once', async () => {
    const { services, db } = buildTestApp();
    const line = await services.reservations.reserve(USMAN, PRODUCTS.cake, 2);
    const results = await Promise.allSettled([
      services.reservations.release(USMAN, line.reservationId),
      services.reservations.release(USMAN, line.reservationId),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(db.products.find((p) => p.id === PRODUCTS.cake).quantity).toBe(5);
  });
});
