import { describe, expect, test } from 'vitest';
import { dateFilterOps, dateFilterTexts, datePresets, en, isFilterEmpty, matchDate, normalizeFilter, type DateFilterOp, type DateFilterPreset } from '../../src';

/** The first and last day each preset covers, for a given now. */
const covered = (op: DateFilterPreset, now: Date) => {
  const days: string[] = [];
  for (let i = -800; i <= 800; i++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12);
    if (matchDate(day, { kind: 'date', op }, now)) days.push([day.getFullYear(), day.getMonth() + 1, day.getDate()].map((n) => String(n).padStart(2, '0')).join('-'));
  }
  return [days[0], days.at(-1), days.length];
};

describe('date presets', () => {
  test('an ordinary day', () => {
    const now = new Date(2026, 7, 14, 15, 30);
    expect(covered('today', now)).toEqual(['2026-08-14', '2026-08-14', 1]);
    expect(covered('yesterday', now)).toEqual(['2026-08-13', '2026-08-13', 1]);
    expect(covered('last7Days', now)).toEqual(['2026-08-08', '2026-08-14', 7]);
    expect(covered('last30Days', now)).toEqual(['2026-07-16', '2026-08-14', 30]);
    expect(covered('thisMonth', now)).toEqual(['2026-08-01', '2026-08-31', 31]);
    expect(covered('lastMonth', now)).toEqual(['2026-07-01', '2026-07-31', 31]);
    expect(covered('thisQuarter', now)).toEqual(['2026-07-01', '2026-09-30', 92]);
    expect(covered('thisYear', now)).toEqual(['2026-01-01', '2026-12-31', 365]);
    expect(covered('lastYear', now)).toEqual(['2025-01-01', '2025-12-31', 365]);
  });

  test('the first day of a year looks back into the last one', () => {
    const now = new Date(2025, 0, 1, 0, 0);
    expect(covered('yesterday', now)).toEqual(['2024-12-31', '2024-12-31', 1]);
    expect(covered('last30Days', now)).toEqual(['2024-12-03', '2025-01-01', 30]);
    expect(covered('lastMonth', now)).toEqual(['2024-12-01', '2024-12-31', 31]);
    expect(covered('thisQuarter', now)).toEqual(['2025-01-01', '2025-03-31', 90]);
    expect(covered('lastYear', now)).toEqual(['2024-01-01', '2024-12-31', 366]);
  });

  test('the 31st, when the month before is shorter', () => {
    expect(covered('lastMonth', new Date(2026, 2, 31, 23, 59))).toEqual(['2026-02-01', '2026-02-28', 28]);
    expect(covered('lastMonth', new Date(2024, 2, 31, 23, 59))).toEqual(['2024-02-01', '2024-02-29', 29]);
    expect(covered('thisQuarter', new Date(2026, 11, 31, 23, 59))).toEqual(['2026-10-01', '2026-12-31', 92]);
  });

  test('a cell without a date never matches, and day strings do', () => {
    const now = new Date(2026, 7, 14);
    for (const op of datePresets(['yesterday', 'last30Days', 'lastMonth', 'thisQuarter', 'thisYear', 'lastYear'])) {
      expect(matchDate(null, { kind: 'date', op }, now), op).toBe(false);
      expect(matchDate('not a date', { kind: 'date', op }, now), op).toBe(false);
    }
    expect(matchDate('2026-07-31', { kind: 'date', op: 'lastMonth' }, now)).toBe(true);
    expect(matchDate('2026-08-01', { kind: 'date', op: 'lastMonth' }, now)).toBe(false);
  });

  test('they need no value, alone or as one of several conditions', () => {
    expect(isFilterEmpty({ kind: 'date', op: 'lastMonth' })).toBe(false);
    const two = { kind: 'date', op: 'lastMonth', join: 'or', more: [{ op: 'yesterday' }] } as const;
    const filter = { ...two, more: [...two.more] };
    expect(normalizeFilter(filter)).toBe(filter);
    const now = new Date(2026, 7, 14);
    expect(['2026-07-05', '2026-08-13', '2026-08-14'].map((d) => matchDate(d, filter, now))).toEqual([true, true, false]);
  });
});

describe('what an editor offers', () => {
  test('three presets unless the app chooses', () => {
    expect(datePresets(undefined)).toEqual(['today', 'last7Days', 'thisMonth']);
    expect(datePresets(['lastYear', 'today'])).toEqual(['lastYear', 'today']);
    expect(datePresets([])).toEqual([]);
  });

  test('repeats and values that are not presets are left out', () => {
    expect(datePresets(['today', 'today', 'nextWeek', 'between', 'toString', 'lastYear'] as DateFilterPreset[])).toEqual(['today', 'lastYear']);
  });

  test('the menu has the presets between the dates and the blanks', () => {
    expect(dateFilterOps(['lastMonth', 'today'], 'on')).toEqual(['on', 'before', 'after', 'between', 'lastMonth', 'today', 'blank', 'notBlank']);
  });

  test('a preset in use stays in the menu when it is not offered', () => {
    expect(dateFilterOps(['today'], 'lastYear')).toEqual(['on', 'before', 'after', 'between', 'today', 'lastYear', 'blank', 'notBlank']);
    expect(dateFilterOps(['today'], 'today')).toEqual(['on', 'before', 'after', 'between', 'today', 'blank', 'notBlank']);
  });

  test('every op has its own text', () => {
    const all: DateFilterOp[] = dateFilterOps(['today', 'yesterday', 'last7Days', 'last30Days', 'thisMonth', 'lastMonth', 'thisQuarter', 'thisYear', 'lastYear'], 'on');
    const texts = dateFilterTexts(en);
    expect(Object.keys(texts).sort()).toEqual([...all].sort());
    expect(new Set(Object.values(texts)).size).toBe(all.length);
    expect(texts.last30Days).toBe('Last 30 days');
  });
});
