const { generateMysteryBox } = require('../../src/domain/mysteryBox');

// Usman: Mystery Box generator
const NOW = new Date('2026-12-11T12:00:00Z');
const inHours = (h) => new Date(NOW.getTime() + h * 3600 * 1000);
const product = (over = {}) => ({ id: 'p1', storeId: 's1', name: 'Bread', originalPrice: 200, quantity: 5, weightGrams: 500, expiresAt: inHours(10), ...over });

describe('generateMysteryBox()', () => {
  test('works out the contents, worth and price (40% of worth)', () => {
    const box = generateMysteryBox(
      [
        { product: product(), quantity: 2 },                                              // 40% off -> 120 each
        { product: product({ id: 'p2', name: 'Cake', originalPrice: 1000, expiresAt: inHours(30) }), quantity: 1 }, // 20% off -> 800
      ],
      NOW,
    );
    expect(box.itemCount).toBe(3);
    expect(box.worth).toBe(120 * 2 + 800);
    expect(box.price).toBe(410); // 1040 * 0.4 = 416 -> rounded down to 410
    expect(box.weightGrams).toBe(1500);
    expect(box.items.map((i) => i.unitPrice)).toEqual([120, 800]);
  });

  test('needs at least 2 items', () => {
    expect(() => generateMysteryBox([{ product: product(), quantity: 1 }], NOW)).toThrow('at least 2');
  });

  test('allows at most 12 items', () => {
    expect(() => generateMysteryBox([{ product: product({ quantity: 20 }), quantity: 13 }], NOW)).toThrow('at most 12');
  });

  test('cannot use more than the stock', () => {
    expect(() => generateMysteryBox([{ product: product({ quantity: 1 }), quantity: 2 }], NOW)).toThrow('Only 1 left');
  });

  test('cannot use expired products', () => {
    expect(() => generateMysteryBox([{ product: product({ expiresAt: inHours(-1) }), quantity: 2 }], NOW)).toThrow('expired');
  });

  test('all items must come from one store', () => {
    expect(() =>
      generateMysteryBox([{ product: product(), quantity: 1 }, { product: product({ id: 'p2', storeId: 's2' }), quantity: 1 }], NOW),
    ).toThrow('own store');
  });

  test('a box never costs less than Rs. 50', () => {
    const box = generateMysteryBox([{ product: product({ originalPrice: 20 }), quantity: 2 }], NOW);
    expect(box.price).toBe(50);
  });
});
