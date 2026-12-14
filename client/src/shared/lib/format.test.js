import { money, formatTimeLeft } from './format';

describe('format helpers', () => {
  it('formats rupees', () => {
    expect(money(1250)).toBe('Rs. 1,250');
  });

  it('shows time left in a friendly way', () => {
    const now = Date.parse('2026-12-11T10:00:00Z');
    expect(formatTimeLeft('2026-12-11T12:30:00Z', now)).toBe('2h 30m left');
    expect(formatTimeLeft('2026-12-13T12:00:00Z', now)).toBe('2d 2h left');
    expect(formatTimeLeft('2026-12-11T09:00:00Z', now)).toBe('Expired');
  });
});
