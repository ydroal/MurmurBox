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
});
