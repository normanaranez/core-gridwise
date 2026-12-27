import type { AggregationKind, BivariantFn } from '../../types.js';

const nums = (values: readonly unknown[]): number[] =>
  values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));

/** Built-in aggregations. Non-numeric values are ignored (except by `count`). */
export const aggregations: Readonly<Record<AggregationKind, (values: readonly unknown[]) => number | null>> = {
  sum: (values) => nums(values).reduce((a, b) => a + b, 0),
  avg: (values) => {
    const n = nums(values);
    return n.length ? n.reduce((a, b) => a + b, 0) / n.length : null;
  },
  min: (values) => {
    const n = nums(values);
    // A loop, not Math.min(...n): spreading 100k+ values overflows the call stack.
    return n.length ? n.reduce((a, b) => (b < a ? b : a)) : null;
  },
  max: (values) => {
    const n = nums(values);
    return n.length ? n.reduce((a, b) => (b > a ? b : a)) : null;
  },
  count: (values) => values.length,
};

/** The moment of a `Date` or an ISO date string (a day without a time is a local day, as cells show it), else NaN. */
export function toTime(v: unknown): number {
  if (v instanceof Date) return v.getTime();
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(v)) return Number.NaN;
  return new Date(v.length === 10 ? `${v}T00:00:00` : v).getTime();
}

/** The earliest or latest of the dates in `values`, as it was given; null when there are none. */
function extremeDate(kind: 'min' | 'max', values: readonly unknown[]): unknown {
  let best: unknown = null;
  let bestTime = Number.NaN;
  for (const v of values) {
    const time = toTime(v);
    if (Number.isNaN(time) || (kind === 'min' ? time >= bestTime : time <= bestTime)) continue;
    best = v;
    bestTime = time;
  }
  return best;
}

/** Runs a built-in or custom aggregation. `min` and `max` also find the earliest and latest date when there are no numbers. */
export function aggregate(
  kind: AggregationKind | BivariantFn<[values: unknown[]], unknown>,
  values: unknown[],
): unknown {
  if (typeof kind === 'function') return kind(values);
  const result = aggregations[kind](values);
  return result === null && (kind === 'min' || kind === 'max') ? extremeDate(kind, values) : result;
}
