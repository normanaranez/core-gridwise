import { localDay } from '../../core/dates.js';
import type { FillBounds, FillCell } from './planFill.js';

/** The value at a position of a series: 0 is the first given value, -1 the one before it. */
type SeriesAt = (index: number) => unknown;

/** `at`, when it gives back every value it was made from: the step is the same all the way. */
const matching = <T>(values: readonly T[], at: (index: number) => T, same: (a: T, b: T) => boolean): ((index: number) => T) | null =>
  values.every((v, i) => same(v, at(i))) ? at : null;

function decimals(n: number): number {
  const [mantissa = '', exponent = '0'] = String(n).split('e');
  return Math.max(0, (mantissa.split('.')[1]?.length ?? 0) - Number(exponent));
}

function numberSeries(values: readonly number[]): SeriesAt | null {
  const [first = 0, second = 0] = values;
  // Rounded to the values' own decimals: 0.1, 0.2 goes on with 0.3, not 0.30000000000000004.
  const digits = Math.min(100, Math.max(...values.map(decimals)));
  const step = second - first;
  return matching(values, (i) => Number((first + step * i).toFixed(digits)), (a, b) => a === b);
}

const lastDay = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
const sameTime = (a: Date, b: Date) => a.getTime() === b.getTime();

function dateSeries(values: readonly Date[]): ((index: number) => Date) | null {
  const [first, second] = values as [Date, Date];
  if (sameTime(first, second)) return matching(values, () => first, sameTime);
  /** Calendar arithmetic, so that a day is a day when the clocks change. The time of day is the first date's. */
  const on = (year: number, month: number, date: number) =>
    new Date(year, month, date, first.getHours(), first.getMinutes(), first.getSeconds(), first.getMilliseconds());
  const [y, m, d] = [first.getFullYear(), first.getMonth(), first.getDate()];

  const months = (second.getFullYear() - y) * 12 + second.getMonth() - m;
  // All on the last day of their month: stay there. Otherwise the same day, or the last one of a shorter month.
  const monthEnds = values.every((v) => v.getDate() === lastDay(v.getFullYear(), v.getMonth()));
  const byMonth = (i: number) => {
    const last = lastDay(y, m + months * i);
    return on(y, m + months * i, monthEnds ? last : Math.min(d, last));
  };
  const days = Math.round((Date.UTC(second.getFullYear(), second.getMonth(), second.getDate()) - Date.UTC(y, m, d)) / 86_400_000);
  const byTime = second.getTime() - first.getTime();
  return (
    (months ? matching(values, byMonth, sameTime) : null) ??
    matching(values, (i) => on(y, m, d + days * i), sameTime) ??
    matching(values, (i) => new Date(first.getTime() + byTime * i), sameTime)
  );
}

/** A `YYYY-MM-DD` string as a local date; null for anything else, including days that don't exist. */
function parseDay(v: unknown): Date | null {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const date = new Date(`${v}T00:00:00`);
  return localDay(date) === v ? date : null;
}

/**
 * The series that two or more values are the start of, or null when they aren't one: numbers, `Date`s or `YYYY-MM-DD`
 * strings with the same step all the way. Dates step by months when they share the day of the month or are all month ends.
 */
export function continueSeries(values: readonly unknown[]): SeriesAt | null {
  if (values.length < 2) return null;
  if (values.every((v): v is number => typeof v === 'number' && Number.isFinite(v))) return numberSeries(values);
  if (values.every((v): v is Date => v instanceof Date && !Number.isNaN(v.getTime()))) return dateSeries(values);
  const days = values.map(parseDay);
  if (!days.every((v) => v !== null)) return null;
  const at = dateSeries(days);
  return at && ((i) => localDay(at(i)));
}

/**
 * For a fill that continues series: the value of a planned cell, or undefined where the source is repeated instead.
 * Each column (each row, filling sideways) is a series of its own.
 * @param valueAt A source cell's value; undefined for a cell that has none to copy (an aggregate, a filler).
 * @param isDataRow False for rows a series passes over without counting them, such as group headers.
 */
export function fillSeries(
  source: FillBounds,
  target: FillBounds,
  valueAt: (rowIndex: number, columnIndex: number) => { value: unknown } | undefined,
  isDataRow: (rowIndex: number) => boolean,
): (cell: FillCell) => { value: unknown } | undefined {
  const down = target.minRowIndex < source.minRowIndex || target.maxRowIndex > source.maxRowIndex;
  // Where each row or column of the target is in the series.
  const positions = new Map<number, number>();
  const [from, to, start] = down
    ? [target.minRowIndex, target.maxRowIndex, source.minRowIndex]
    : [target.minColumnIndex, target.maxColumnIndex, source.minColumnIndex];
  const counts = (i: number) => !down || isDataRow(i);
  for (let i = start, n = 0; i <= to; i++) if (counts(i)) positions.set(i, n++);
  for (let i = start - 1, n = -1; i >= from; i--) if (counts(i)) positions.set(i, n--);

  const lines = new Map<number, SeriesAt | null>();
  const seriesOf = (line: number): SeriesAt | null => {
    const values: unknown[] = [];
    const end = down ? source.maxRowIndex : source.maxColumnIndex;
    for (let i = start; i <= end; i++) {
      if (!counts(i)) continue;
      const cell = down ? valueAt(i, line) : valueAt(line, i);
      if (!cell) return null;
      values.push(cell.value);
    }
    return continueSeries(values);
  };
  return (cell) => {
    const line = down ? cell.columnIndex : cell.rowIndex;
    let at = lines.get(line);
    if (at === undefined) lines.set(line, (at = seriesOf(line)));
    const position = positions.get(down ? cell.rowIndex : cell.columnIndex);
    return at && position !== undefined ? { value: at(position) } : undefined;
  };
}
