import { describe, it, expect, vi, afterEach } from 'vitest';
import { formatDate, formatDateUtc, timeSince } from '@/utils/date';

describe('formatDate', () => {
  it('formats in local time with zero padding', () => {
    expect(formatDate(new Date(2024, 0, 5, 3, 7))).toBe('2024/01/05 03:07');
  });
});

describe('formatDateUtc', () => {
  it('formats in UTC', () => {
    expect(formatDateUtc('2023-01-01T00:00:00Z')).toBe('2023/01/01 00:00');
    expect(formatDateUtc('2023-12-31T23:59:00Z')).toBe('2023/12/31 23:59');
  });
});

describe('timeSince', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const at = ms => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-06-15T12:00:00Z'));
    return new Date(Date.now() - ms);
  };

  it('returns seconds, minutes, hours, days and months', () => {
    expect(timeSince(at(30 * 1000))).toBe('30 seconds ago');
    expect(timeSince(at(5 * 60 * 1000))).toBe('5m');
    expect(timeSince(at(3 * 3600 * 1000))).toBe('3h');
    expect(timeSince(at(2 * 86400 * 1000))).toBe('2d');
    expect(timeSince(at(60 * 86400 * 1000))).toBe('2 months ago');
  });

  it('returns a date string after one year', () => {
    const date = at(400 * 86400 * 1000);
    expect(timeSince(date)).toBe(date.toLocaleDateString());
  });

  it('pins the boundaries: a unit only rolls over once it is strictly exceeded', () => {
    expect(timeSince(at(0))).toBe('0 seconds ago');
    expect(timeSince(at(60 * 1000))).toBe('60 seconds ago');
    expect(timeSince(at(61 * 1000))).toBe('1m');
    expect(timeSince(at(3600 * 1000))).toBe('60m');
    expect(timeSince(at(3601 * 1000))).toBe('1h');
    expect(timeSince(at(86400 * 1000))).toBe('24h');
    expect(timeSince(at(86401 * 1000))).toBe('1d');
  });
});

describe('formatDate with strings', () => {
  it('accepts an ISO string and pads midnight and 23:59', () => {
    expect(formatDate(new Date(2024, 11, 31, 23, 59).toISOString())).toBe('2024/12/31 23:59');
    expect(formatDate(new Date(2025, 0, 1, 0, 0).toISOString())).toBe('2025/01/01 00:00');
  });
});
