import { describe, it, expect } from 'vitest';
import {
  dayKey,
  addMonths,
  monthGrid,
  diaryDayMap,
  latestMonth,
  monthsFrom,
  diariesInMonths,
  monthLabel,
  rangeLabel
} from '@/utils/calendar';

describe('calendar utils', () => {
  describe('dayKey', () => {
    it('uses the UTC date', () => {
      expect(dayKey('2026-11-30T23:30:00Z')).toBe('2026-11-30');
      expect(dayKey('2026-12-01T00:00:00Z')).toBe('2026-12-01');
    });
  });

  describe('addMonths', () => {
    it('moves across year boundaries in both directions', () => {
      expect(addMonths({ year: 2026, month: 11 }, 1)).toEqual({ year: 2027, month: 0 });
      expect(addMonths({ year: 2026, month: 0 }, -1)).toEqual({ year: 2025, month: 11 });
      expect(addMonths({ year: 2026, month: 5 }, -18)).toEqual({ year: 2024, month: 11 });
    });
  });

  describe('monthGrid', () => {
    it('starts on Monday and pads with days of the neighbouring months', () => {
      // 2026-12-01 は火曜
      const grid = monthGrid(2026, 11);
      expect(grid[0][0]).toEqual({ key: '2026-11-30', day: 30, inMonth: false });
      expect(grid[0][1]).toEqual({ key: '2026-12-01', day: 1, inMonth: true });
      expect(grid.every(row => row.length === 7)).toBe(true);
      expect(grid.flat().filter(c => c.inMonth).length).toBe(31);
    });

    it('has no leading padding when the month starts on Monday', () => {
      // 2026-06-01 は月曜
      const grid = monthGrid(2026, 5);
      expect(grid[0][0]).toEqual({ key: '2026-06-01', day: 1, inMonth: true });
    });

    it('pads six days when the month starts on Sunday', () => {
      // 2026-02-01 は日曜(2 月は 28 日。月曜始まりで 4 週ちょうどにはならない)
      const grid = monthGrid(2026, 1);
      expect(grid[0].filter(c => !c.inMonth).length).toBe(6);
      expect(grid[0][6]).toEqual({ key: '2026-02-01', day: 1, inMonth: true });
    });

    it('handles leap years', () => {
      expect(
        monthGrid(2024, 1)
          .flat()
          .filter(c => c.inMonth).length
      ).toBe(29);
      expect(
        monthGrid(2026, 1)
          .flat()
          .filter(c => c.inMonth).length
      ).toBe(28);
    });

    it('uses only the number of weeks needed', () => {
      // 2026-02 は月曜始まりでも日曜始まりでもない: 2/1(日)〜2/28(土) → 5 週
      expect(monthGrid(2026, 1).length).toBe(5);
      // 2026-03-01 は日曜、31 日: 6 週
      expect(monthGrid(2026, 2).length).toBe(6);
    });
  });

  describe('diaryDayMap', () => {
    it('keeps the newest diary of each day', () => {
      const a = { postId: 'a', createdAt: '2026-12-02T08:00:00Z' };
      const b = { postId: 'b', createdAt: '2026-12-02T20:00:00Z' };
      const c = { postId: 'c', createdAt: '2026-12-03T01:00:00Z' };
      const map = diaryDayMap([a, b, c]);
      expect(map['2026-12-02']).toBe(b);
      expect(map['2026-12-03']).toBe(c);
      expect(Object.keys(map).length).toBe(2);
    });

    it('works regardless of the input order', () => {
      const a = { postId: 'a', createdAt: '2026-12-02T08:00:00Z' };
      const b = { postId: 'b', createdAt: '2026-12-02T20:00:00Z' };
      expect(diaryDayMap([b, a])['2026-12-02']).toBe(b);
    });
  });

  describe('latestMonth', () => {
    it('returns the month of the newest diary', () => {
      const diaries = [{ createdAt: '2026-11-28T10:00:00Z' }, { createdAt: '2024-05-12T10:00:00Z' }];
      expect(latestMonth(diaries)).toEqual({ year: 2026, month: 10 });
    });

    it('falls back to the current month with no diaries', () => {
      expect(latestMonth([], new Date('2026-12-11T10:00:00Z'))).toEqual({ year: 2026, month: 11 });
    });
  });

  describe('months and labels', () => {
    it('lists months from oldest to the anchor', () => {
      expect(monthsFrom({ year: 2026, month: 0 }, 2)).toEqual([
        { year: 2025, month: 11 },
        { year: 2026, month: 0 }
      ]);
      expect(monthsFrom({ year: 2026, month: 3 }, 1)).toEqual([{ year: 2026, month: 3 }]);
    });

    it('filters diaries to the shown months and keeps the order', () => {
      const diaries = [
        { postId: 1, createdAt: '2026-12-02T10:00:00Z' },
        { postId: 2, createdAt: '2026-11-30T23:30:00Z' },
        { postId: 3, createdAt: '2026-10-31T10:00:00Z' }
      ];
      const anchor = { year: 2026, month: 11 };
      expect(diariesInMonths(diaries, anchor, 1).map(d => d.postId)).toEqual([1]);
      expect(diariesInMonths(diaries, anchor, 2).map(d => d.postId)).toEqual([1, 2]);
    });

    it('formats labels', () => {
      expect(monthLabel({ year: 2026, month: 11 })).toBe('2026年12月');
      expect(rangeLabel({ year: 2026, month: 11 }, 1)).toBe('12月');
      expect(rangeLabel({ year: 2026, month: 11 }, 2)).toBe('11〜12月');
      expect(rangeLabel({ year: 2026, month: 0 }, 2)).toBe('12〜1月');
    });
  });
});
