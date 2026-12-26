import { afterEach, describe, expect, test } from 'vitest';
import { continueSeries, fillSeries } from '../../src/features/fill/fillSeries';
import { planFill } from '../../src/features/fill/planFill';

const next = (values: unknown[], ...indexes: number[]) => {
  const at = continueSeries(values);
  return at && indexes.map(at);
};
const day = (y: number, m: number, d: number, ...time: number[]) => new Date(y, m - 1, d, ...time);

describe('continueSeries', () => {
  test('numbers with an even step go on, in both directions', () => {
    expect(next([2, 3], 2, 3, -1)).toEqual([4, 5, 1]);
    expect(next([10, 20, 30], 3)).toEqual([40]);
    expect(next([5, 3], 2, 3, 4)).toEqual([1, -1, -3]);
    expect(next([7, 7], 2)).toEqual([7]);
  });

  test('decimals have no rounding errors', () => {
    expect(next([0.1, 0.2], 2, 6)).toEqual([0.3, 0.7]);
    expect(next([1.1, 1.2, 1.3], 3)).toEqual([1.4]);
    expect(next([1e-7, 2e-7], 2)).toEqual([3e-7]);
    expect(next([1, 1.25], 2)).toEqual([1.5]);
  });

  test('one value, an uneven step, and anything but numbers and dates are not a series', () => {
    for (const values of [[], [5], [1, 2, 4], ['a', 'b'], ['1', '2'], [1, null], [1, '2026-01-01'], [Number.NaN, 1], [1, Number.POSITIVE_INFINITY]]) {
      expect(continueSeries(values)).toBeNull();
    }
    expect(continueSeries([day(2026, 1, 1), '2026-01-02'])).toBeNull();
    expect(continueSeries([new Date(Number.NaN), new Date(Number.NaN)])).toBeNull();
    expect(continueSeries(['2026-02-30', '2026-03-01'])).toBeNull();
  });

  test('dates go on by days', () => {
    expect(next([day(2026, 3, 30), day(2026, 3, 31)], 2, -1)).toEqual([day(2026, 4, 1), day(2026, 3, 29)]);
    expect(next([day(2026, 3, 2), day(2026, 3, 9)], 2)).toEqual([day(2026, 3, 16)]);
    expect(next(['2026-12-30', '2026-12-31'], 2)).toEqual(['2027-01-01']);
  });

  test('dates go on by months: the same day of the month, or the last one', () => {
    expect(next(['2026-01-15', '2026-02-15'], 2, 12, -1)).toEqual(['2026-03-15', '2027-01-15', '2025-12-15']);
    expect(next(['2024-05-01', '2025-05-01'], 2)).toEqual(['2026-05-01']);
    expect(next(['2026-01-31', '2026-02-28'], 2, 3)).toEqual(['2026-03-31', '2026-04-30']);
    expect(next(['2026-01-30', '2026-03-30'], 2)).toEqual(['2026-05-30']);
    expect(next(['2025-12-30', '2026-01-30'], 2, 3)).toEqual(['2026-02-28', '2026-03-30']);
  });

  test('dates with a time keep it, or go on by the time between them', () => {
    expect(next([day(2026, 3, 1, 9, 30), day(2026, 3, 2, 9, 30)], 2)).toEqual([day(2026, 3, 3, 9, 30)]);
    expect(next([day(2026, 3, 1, 9), day(2026, 3, 1, 9, 45)], 2)).toEqual([day(2026, 3, 1, 10, 30)]);
  });

  describe('when the clocks change', () => {
    const original = process.env.TZ;
    afterEach(() => {
      if (original === undefined) delete process.env.TZ;
      else process.env.TZ = original;
    });
    test('days stay at midnight', () => {
      process.env.TZ = 'Europe/Berlin'; // clocks go forward on 29 March 2026
      const [a, b] = next([day(2026, 3, 27), day(2026, 3, 28)], 3, 4) as Date[];
      expect([a!.getDate(), a!.getHours(), b!.getDate(), b!.getHours()]).toEqual([30, 0, 31, 0]);
    });
  });
});

describe('fillSeries', () => {
  const b = (minRowIndex: number, maxRowIndex: number, minColumnIndex: number, maxColumnIndex: number) => ({ minRowIndex, maxRowIndex, minColumnIndex, maxColumnIndex });
  type Bounds = ReturnType<typeof b>;
  /** Every filled cell as `row,column=value`; `=` alone where the source is repeated instead. */
  const run = (source: Bounds, target: Bounds, cells: Record<string, unknown>, headers: number[] = []) => {
    const series = fillSeries(source, target, (r, c) => (`${r},${c}` in cells ? { value: cells[`${r},${c}`] } : undefined), (r) => !headers.includes(r));
    return planFill(source, target).map((c) => `${c.rowIndex},${c.columnIndex}=${String(series(c)?.value ?? '')}`);
  };

  test('each column goes on by itself, and one that is not a series repeats', () => {
    expect(run(b(0, 1, 0, 1), b(0, 3, 0, 1), { '0,0': 2, '1,0': 3, '0,1': 'a', '1,1': 'b' })).toEqual(['2,0=4', '2,1=', '3,0=5', '3,1=']);
  });
  test('upwards it counts back', () => {
    expect(run(b(2, 3, 0, 0), b(0, 3, 0, 0), { '2,0': 10, '3,0': 20 })).toEqual(['0,0=-10', '1,0=0']);
  });
  test('sideways each row goes on by itself', () => {
    expect(run(b(0, 1, 1, 2), b(0, 1, 0, 3), { '0,1': 1, '0,2': 2, '1,1': 10, '1,2': 20 })).toEqual(['0,0=0', '0,3=3', '1,0=0', '1,3=30']);
  });
  test('group header rows are not counted, in the source or in the target', () => {
    expect(run(b(0, 2, 0, 0), b(0, 5, 0, 0), { '0,0': 1, '2,0': 2 }, [1, 4])).toEqual(['3,0=3', '4,0=', '5,0=4']);
    expect(run(b(3, 4, 0, 0), b(0, 4, 0, 0), { '3,0': 5, '4,0': 6 }, [1])).toEqual(['0,0=3', '1,0=', '2,0=4']);
  });
  test('a source cell without a value to copy means no series', () => {
    expect(run(b(0, 1, 0, 0), b(0, 2, 0, 0), { '0,0': 1 })).toEqual(['2,0=']);
  });
  test('one row, as Mod+D uses, repeats', () => {
    expect(run(b(0, 0, 0, 1), b(0, 2, 0, 1), { '0,0': 1, '0,1': 2 })).toEqual(['1,0=', '1,1=', '2,0=', '2,1=']);
  });
});
