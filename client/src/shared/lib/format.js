export const money = (value) => `Rs. ${Number(value || 0).toLocaleString('en-PK')}`;

export function timeLeftParts(expiresAt, now = Date.now()) {
  const ms = Math.max(0, Date.parse(expiresAt) - now);
  const totalSeconds = Math.floor(ms / 1000);
  return {
    ms,
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

export function formatTimeLeft(expiresAt, now = Date.now()) {
  const { ms, days, hours, minutes, seconds } = timeLeftParts(expiresAt, now);
  if (ms <= 0) return 'Expired';
  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${minutes}m left`;
  return `${minutes}m ${String(seconds).padStart(2, '0')}s left`;
}

export const formatDateTime = (value) =>
  new Date(value).toLocaleString('en-PK', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export const kg = (grams) => `${Math.round((grams / 1000) * 10) / 10} kg`;

export const paymentLabels = { card: 'Card (demo)', jazzcash: 'JazzCash (demo)', easypaisa: 'EasyPaisa (demo)', cash: 'Pay at pickup' };

// Same tiers as server/src/domain/pricing.js, shown on the product page
export const PRICE_TIERS = [
  { label: 'More than 2 days', percent: 10, maxHours: Infinity, minHours: 48 },
  { label: '1 to 2 days', percent: 20, maxHours: 48, minHours: 24 },
  { label: '12 to 24 hours', percent: 30, maxHours: 24, minHours: 12 },
  { label: '6 to 12 hours', percent: 40, maxHours: 12, minHours: 6 },
  { label: '2 to 6 hours', percent: 55, maxHours: 6, minHours: 2 },
  { label: 'Last 2 hours', percent: 70, maxHours: 2, minHours: 0 },
];

export const categoryEmoji = { bakery: '🥐', 'cakes-desserts': '🍰', 'fruits-veg': '🍓', 'meals-drinks': '🍔' };
