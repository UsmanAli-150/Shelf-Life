// Helpers for the owner portal (Tahir). Data now comes from the API, not sample arrays.
export { money } from '../../lib/format';

export const formatDate = (value) =>
  new Date(value).toLocaleString('en-PK', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** Fresh / Soon / Urgent / Expired, from an ISO expiry time. */
export function getExpiryStatus(expiresAt, now = Date.now()) {
  const hours = (Date.parse(expiresAt) - now) / 3_600_000;
  if (hours <= 0) return 'Expired';
  if (hours <= 6) return 'Urgent';
  if (hours <= 24) return 'Soon';
  return 'Fresh';
}

/** ISO time -> value for <input type="datetime-local"> in the user's own timezone. */
export function toLocalInput(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Same formula as server/src/domain/mysteryBox.js, so the owner sees the price before saving. */
export function previewBoxPrice(worth) {
  return Math.max(50, Math.floor((worth * 0.4) / 10) * 10);
}
