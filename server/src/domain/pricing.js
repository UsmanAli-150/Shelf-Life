/**
 * Dynamic pricing (Usman).
 *
 * The closer a product gets to its expiry time, the bigger the discount.
 * Prices are rounded DOWN to the nearest Rs. 5 and never go below Rs. 5.
 *
 *   more than 48 hours left  -> 10% off
 *   24 to 48 hours           -> 20% off
 *   12 to 24 hours           -> 30% off
 *   6 to 12 hours            -> 40% off
 *   2 to 6 hours             -> 55% off
 *   2 hours or less          -> 70% off
 *   expired                  -> cannot be sold (null)
 */
const DISCOUNT_TIERS = [
  { maxHours: 2, percent: 70 },
  { maxHours: 6, percent: 55 },
  { maxHours: 12, percent: 40 },
  { maxHours: 24, percent: 30 },
  { maxHours: 48, percent: 20 },
  { maxHours: Infinity, percent: 10 },
];

const HOUR = 60 * 60 * 1000;

function hoursUntil(expiresAt, now = new Date()) {
  return (new Date(expiresAt).getTime() - new Date(now).getTime()) / HOUR;
}

function discountFor(hoursLeft) {
  if (hoursLeft <= 0) return null;
  return DISCOUNT_TIERS.find((tier) => hoursLeft <= tier.maxHours).percent;
}

function roundDownTo5(amount) {
  return Math.max(5, Math.floor(amount / 5) * 5);
}

/**
 * @param {number} originalPrice  full price in rupees
 * @param {Date|string} expiresAt
 * @param {Date} [now]
 * @returns {{ price: number, discountPercent: number, hoursLeft: number } | null}
 *          null when the product has already expired
 */
function calculateCurrentPrice(originalPrice, expiresAt, now = new Date()) {
  if (!Number.isFinite(originalPrice) || originalPrice <= 0) {
    throw new Error('originalPrice must be a positive number');
  }
  const hoursLeft = hoursUntil(expiresAt, now);
  const discountPercent = discountFor(hoursLeft);
  if (discountPercent === null) return null;

  const price = Math.min(originalPrice, roundDownTo5((originalPrice * (100 - discountPercent)) / 100));
  return { price, discountPercent, hoursLeft };
}

module.exports = { calculateCurrentPrice, discountFor, hoursUntil, roundDownTo5, DISCOUNT_TIERS };
