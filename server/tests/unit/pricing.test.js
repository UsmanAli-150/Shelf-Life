const { calculateCurrentPrice, roundDownTo5 } = require('../../src/domain/pricing');

// Usman: dynamic pricing boundaries
const NOW = new Date('2026-12-11T12:00:00Z');
const at = (hours) => new Date(NOW.getTime() + hours * 60 * 60 * 1000);
const priceAt = (hours, original = 1000) => calculateCurrentPrice(original, at(hours), NOW);

describe('calculateCurrentPrice()', () => {
  test.each([
    [72, 10, 900],
    [48.01, 10, 900],
    [48, 20, 800],   // exactly 48 h belongs to the 24-48 h tier
    [24.5, 20, 800],
    [24, 30, 700],
    [12, 40, 600],
    [6, 55, 450],
    [2.01, 55, 450],
    [2, 70, 300],    // exactly 2 h left: biggest discount
    [0.1, 70, 300],
  ])('%s hours left -> %s%% off -> Rs. %s', (hours, percent, price) => {
    const result = priceAt(hours);
    expect(result.discountPercent).toBe(percent);
    expect(result.price).toBe(price);
  });

  test('an expired product has no price', () => {
    expect(priceAt(0)).toBeNull();
    expect(priceAt(-5)).toBeNull();
  });

  test('prices are rounded down to the nearest Rs. 5', () => {
    expect(priceAt(30, 333).price).toBe(265); // 333 * 0.8 = 266.4 -> 265
    expect(roundDownTo5(99)).toBe(95);
  });

  test('a price never goes below Rs. 5', () => {
    expect(priceAt(1, 10).price).toBe(5);
  });

  test('the discounted price is never higher than the original', () => {
    expect(priceAt(100, 7).price).toBeLessThanOrEqual(7);
  });

  test('rejects a missing or negative original price', () => {
    expect(() => calculateCurrentPrice(0, at(5), NOW)).toThrow();
    expect(() => calculateCurrentPrice(-10, at(5), NOW)).toThrow();
  });
});
