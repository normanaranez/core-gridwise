/**
 * Value-level filter logic for the built-in filter types. These functions are
 * pure so they can run on the client (through TanStack Table) and be unit
 * tested, and so servers can mirror the same semantics.
 */

import type { GridLocale } from '../i18n/locales/en.js';

/** How the conditions of one filter are joined. */
export type FilterJoin = 'and' | 'or';

export type TextFilterOp =
  | 'contains'
  | 'notContains'
  | 'equals'
  | 'startsWith'
  | 'endsWith'
  | 'blank'
  | 'notBlank';

export interface TextFilterCondition {
  op: TextFilterOp;
  value?: string;
}

export interface TextFilterValue extends TextFilterCondition {
  kind: 'text';
  /** How the conditions are joined. Only with `more`. */
  join?: FilterJoin;
  /** Conditions after the first one. */
  more?: TextFilterCondition[];
}

export type NumberFilterOp =
  | 'equals'
  | 'notEquals'
  | 'lessThan'
  | 'lessThanOrEqual'
  | 'greaterThan'
  | 'greaterThanOrEqual'
  | 'between'
  | 'blank'
  | 'notBlank';

export interface NumberFilterCondition {
  op: NumberFilterOp;
  value?: number;
  valueTo?: number;
}

export interface NumberFilterValue extends NumberFilterCondition {
  kind: 'number';
  /** How the conditions are joined. Only with `more`. */
  join?: FilterJoin;
  /** Conditions after the first one. */
  more?: NumberFilterCondition[];
}

/** Date filters that need no value. They are worked out from the current day each time. */
export type DateFilterPreset =
  | 'today'
  | 'yesterday'
  | 'last7Days'
  | 'last30Days'
  | 'thisMonth'
  | 'lastMonth'
  | 'thisQuarter'
  | 'thisYear'
  | 'lastYear';

export type DateFilterOp = 'on' | 'before' | 'after' | 'between' | DateFilterPreset | 'blank' | 'notBlank';

export interface DateFilterCondition {
  op: DateFilterOp;
  /** ISO date string `YYYY-MM-DD`. */
  value?: string;
  valueTo?: string;
}

export interface DateFilterValue extends DateFilterCondition {
  kind: 'date';
  /** How the conditions are joined. Only with `more`. */
  join?: FilterJoin;
  /** Conditions after the first one. */
  more?: DateFilterCondition[];
}

export interface SetFilterValue {
  kind: 'set';
  values: string[];
}

export type ColumnFilterValue = TextFilterValue | NumberFilterValue | DateFilterValue | SetFilterValue;

type JoinedFilterValue = Exclude<ColumnFilterValue, SetFilterValue>;
type FilterCondition<T extends JoinedFilterValue> = Omit<T, 'kind' | 'join' | 'more'>;

/** Every op, so that a stored condition can be checked; `false` marks the ones that need no value. */
const NEEDS_VALUE: { [K in JoinedFilterValue['kind']]: Record<Extract<JoinedFilterValue, { kind: K }>['op'], boolean> } = {
  text: { contains: true, notContains: true, equals: true, startsWith: true, endsWith: true, blank: false, notBlank: false },
  number: {
    equals: true,
    notEquals: true,
    lessThan: true,
    lessThanOrEqual: true,
    greaterThan: true,
    greaterThanOrEqual: true,
    between: true,
    blank: false,
    notBlank: false,
  },
  date: {
    on: true,
    before: true,
    after: true,
    between: true,
    today: false,
    yesterday: false,
    last7Days: false,
    last30Days: false,
    thisMonth: false,
    lastMonth: false,
    thisQuarter: false,
    thisYear: false,
    lastYear: false,
    blank: false,
    notBlank: false,
  },
};

/** Whether a condition of a filter with `more`, which may come from storage, is finished: a known op and a usable value. */
function isFinished(kind: JoinedFilterValue['kind'], condition: unknown): boolean {
  if (typeof condition !== 'object' || condition === null) return false;
  const { op, value } = condition as { op?: unknown; value?: unknown };
  const ops: Record<string, boolean> = NEEDS_VALUE[kind];
  if (typeof op !== 'string' || !Object.hasOwn(ops, op)) return false;
  if (!ops[op]) return true;
  if (kind === 'number') return typeof value === 'number' && !Number.isNaN(value);
  // A date that can't be read matches everything, which would defeat "or".
  return typeof value === 'string' && value !== '' && (kind === 'text' || toDayKey(value) !== null);
}

/** The finished conditions, in order. */
function finishedConditions<T extends JoinedFilterValue>(filter: T): FilterCondition<T>[] {
  // Alone, a condition keeps the looser rule it has always had.
  if (filter.more === undefined) return isFirstEmpty(filter) ? [] : [filter];
  const more: unknown[] = Array.isArray(filter.more) ? filter.more : [];
  return [filter, ...more].filter((c) => isFinished(filter.kind, c)) as FilterCondition<T>[];
}

/** Tests every finished condition. Without one, the filter matches everything. */
function matchConditions<T extends JoinedFilterValue>(filter: T, test: (condition: FilterCondition<T>) => boolean): boolean {
  // Most filters have one condition, and this runs for every cell.
  if (filter.more === undefined) return test(filter);
  const conditions = finishedConditions(filter);
  if (conditions.length === 0) return true;
  return filter.join === 'or' ? conditions.some(test) : conditions.every(test);
}

const isBlank = (v: unknown): boolean => v === null || v === undefined || v === '';

export const toText = (v: unknown): string => {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return v.toISOString();
  return String(v);
};

export function matchText(cellValue: unknown, filter: TextFilterValue): boolean {
  return matchConditions(filter, (condition) => matchTextCondition(cellValue, condition));
}

function matchTextCondition(cellValue: unknown, filter: TextFilterCondition): boolean {
  if (filter.op === 'blank') return isBlank(cellValue);
  if (filter.op === 'notBlank') return !isBlank(cellValue);
  const needle = (filter.value ?? '').toLowerCase();
  if (needle === '') return true;
  const hay = toText(cellValue).toLowerCase();
  switch (filter.op) {
    case 'contains':
      return hay.includes(needle);
    case 'notContains':
      return !hay.includes(needle);
    case 'equals':
      return hay === needle;
    case 'startsWith':
      return hay.startsWith(needle);
    case 'endsWith':
      return hay.endsWith(needle);
  }
}

const toNumber = (v: unknown): number | null => {
  if (typeof v === 'number') return Number.isNaN(v) ? null : v;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    return Number.isNaN(n) ? null : n;
  }
  return null;
};

export function matchNumber(cellValue: unknown, filter: NumberFilterValue): boolean {
  return matchConditions(filter, (condition) => matchNumberCondition(cellValue, condition));
}

function matchNumberCondition(cellValue: unknown, filter: NumberFilterCondition): boolean {
  const n = toNumber(cellValue);
  const op = filter.op;
  if (op === 'blank') return n === null;
  if (op === 'notBlank') return n !== null;
  const a = filter.value;
  if (a === undefined || Number.isNaN(a)) return true;
  if (n === null) return false;
  switch (op) {
    case 'equals':
      return n === a;
    case 'notEquals':
      return n !== a;
    case 'lessThan':
      return n < a;
    case 'lessThanOrEqual':
      return n <= a;
    case 'greaterThan':
      return n > a;
    case 'greaterThanOrEqual':
      return n >= a;
    case 'between': {
      const b = filter.valueTo;
      // `null` is what NaN becomes in JSON.
      if (typeof b !== 'number' || Number.isNaN(b)) return n >= a;
      return n >= Math.min(a, b) && n <= Math.max(a, b);
    }
    default:
      return true;
  }
}

/** Returns the local calendar day as a sortable `YYYY-MM-DD` key. */
export function toDayKey(v: unknown): string | null {
  let d: Date;
  if (v instanceof Date) d = v;
  else if (typeof v === 'string' || typeof v === 'number') {
    if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
    d = new Date(v);
  } else return null;
  if (Number.isNaN(d.getTime())) return null;
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** The day that many days before now. */
const daysBefore = (now: Date, days: number) => toDayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days)) as string;

/** A day's quarter, such as `2026-2`: the third one, counted from 0. */
const quarterOf = (day: string) => `${day.slice(0, 4)}-${Math.floor((Number(day.slice(5, 7)) - 1) / 3)}`;

export function matchDate(cellValue: unknown, filter: DateFilterValue, now: Date = new Date()): boolean {
  return matchConditions(filter, (condition) => matchDateCondition(cellValue, condition, now));
}

function matchDateCondition(cellValue: unknown, filter: DateFilterCondition, now: Date): boolean {
  const day = toDayKey(cellValue);
  const today = toDayKey(now) as string;
  switch (filter.op) {
    case 'blank':
      return day === null;
    case 'notBlank':
      return day !== null;
    case 'today':
      return day === today;
    case 'yesterday':
      return day === daysBefore(now, 1);
    case 'last7Days':
      return day !== null && day >= daysBefore(now, 6) && day <= today;
    case 'last30Days':
      return day !== null && day >= daysBefore(now, 29) && day <= today;
    case 'thisMonth':
      return day !== null && day.slice(0, 7) === today.slice(0, 7);
    case 'lastMonth':
      // Day 0 is the last day of the month before.
      return day !== null && day.slice(0, 7) === daysBefore(now, now.getDate()).slice(0, 7);
    case 'thisQuarter':
      return day !== null && quarterOf(day) === quarterOf(today);
    case 'thisYear':
      return day !== null && day.slice(0, 4) === today.slice(0, 4);
    case 'lastYear':
      return day !== null && Number(day.slice(0, 4)) === now.getFullYear() - 1;
    default:
      break;
  }
  const a = filter.value ? toDayKey(filter.value) : null;
  if (!a) return true;
  if (day === null) return false;
  switch (filter.op) {
    case 'on':
      return day === a;
    case 'before':
      return day < a;
    case 'after':
      return day > a;
    case 'between': {
      const b = filter.valueTo ? toDayKey(filter.valueTo) : null;
      if (!b) return day >= a;
      return day >= (a < b ? a : b) && day <= (a < b ? b : a);
    }
    default:
      return true;
  }
}

const DATE_OPS: readonly DateFilterOp[] = ['on', 'before', 'after', 'between'];

const isDatePreset = (op: string): op is DateFilterPreset =>
  Object.hasOwn(NEEDS_VALUE.date, op) && !NEEDS_VALUE.date[op as DateFilterOp] && op !== 'blank' && op !== 'notBlank';

/** The presets a date filter offers: the app's own choice, without repeats and unknown ones, or the usual three. */
export function datePresets(presets: readonly DateFilterPreset[] = ['today', 'last7Days', 'thisMonth']): DateFilterPreset[] {
  return [...new Set(presets)].filter(isDatePreset);
}

/** The ops in a date filter's menu, in order. A preset in use is there even when it isn't offered. */
export function dateFilterOps(presets: readonly DateFilterPreset[], current: DateFilterOp): DateFilterOp[] {
  return [...new Set([...DATE_OPS, ...presets, ...(isDatePreset(current) ? [current] : []), 'blank', 'notBlank'] as const)];
}

/** Whether a date op is used with a date. */
export const dateOpNeedsValue = (op: DateFilterOp): boolean => DATE_OPS.includes(op);

/** The text of every date op. */
export const dateFilterTexts = (t: GridLocale): Record<DateFilterOp, string> => ({
  on: t.filterOn,
  before: t.filterBefore,
  after: t.filterAfter,
  between: t.filterBetween,
  today: t.filterToday,
  yesterday: t.filterYesterday,
  last7Days: t.filterLast7Days,
  last30Days: t.filterLast30Days,
  thisMonth: t.filterThisMonth,
  lastMonth: t.filterLastMonth,
  thisQuarter: t.filterThisQuarter,
  thisYear: t.filterThisYear,
  lastYear: t.filterLastYear,
  blank: t.filterBlank,
  notBlank: t.filterNotBlank,
});

export function matchSet(cellValue: unknown, filter: SetFilterValue): boolean {
  return filter.values.includes(toText(cellValue));
}

export function matchFilter(cellValue: unknown, filter: ColumnFilterValue): boolean {
  switch (filter.kind) {
    case 'text':
      return matchText(cellValue, filter);
    case 'number':
      return matchNumber(cellValue, filter);
    case 'date':
      return matchDate(cellValue, filter);
    case 'set':
      return matchSet(cellValue, filter);
  }
}

/** Whether a filter's only condition is unfinished: it needs a value and has none. */
function isFirstEmpty(filter: JoinedFilterValue): boolean {
  switch (filter.kind) {
    case 'text':
      return filter.op !== 'blank' && filter.op !== 'notBlank' && !filter.value;
    case 'number':
      return filter.op !== 'blank' && filter.op !== 'notBlank' && (filter.value === undefined || Number.isNaN(filter.value));
    case 'date':
      return NEEDS_VALUE.date[filter.op] !== false && !filter.value;
  }
}

/** True when the filter value no longer constrains anything and can be removed. */
export function isFilterEmpty(filter: unknown): boolean {
  if (!isColumnFilterValue(filter)) return true;
  return filter.kind !== 'set' && finishedConditions(filter).length === 0;
}

/**
 * The filter with its finished conditions only, as the grid stores it: the next one takes the place of an unfinished
 * first one, `join` and `more` are there only for two or more, and an unknown `join` becomes `'and'`. Returns the same
 * object when there is nothing to change, and undefined when no condition is finished.
 */
export function normalizeFilter(filter: ColumnFilterValue): ColumnFilterValue | undefined {
  if (!isColumnFilterValue(filter)) return undefined;
  if (filter.kind === 'set') return filter;
  const [first, ...more] = finishedConditions(filter);
  if (!first) return undefined;
  const join: FilterJoin = filter.join === 'or' ? 'or' : 'and';
  const clean = more.length ? filter.join === join && filter.more?.length === more.length : !('join' in filter) && !('more' in filter);
  if (first === filter && clean) return filter;
  const { op, value, valueTo } = first as NumberFilterCondition;
  return {
    kind: filter.kind,
    op,
    ...(value === undefined ? {} : { value }),
    ...(valueTo === undefined ? {} : { valueTo }),
    ...(more.length ? { join, more } : {}),
  } as ColumnFilterValue;
}

export function isColumnFilterValue(v: unknown): v is ColumnFilterValue {
  if (typeof v !== 'object' || v === null || !('kind' in v)) return false;
  const kind = (v as { kind: unknown }).kind;
  return kind === 'text' || kind === 'number' || kind === 'date' || kind === 'set';
}

/**
 * Text in the form searches compare: lower case and without accents, so "jose" finds "José". Only the combining marks
 * of Latin, Greek and Cyrillic are dropped; in other scripts a mark makes another letter. NFC puts the rest back
 * together: Korean syllables would otherwise match by their first letters.
 */
export function toSearchText(text: string): string {
  const lower = text.toLowerCase();
  // oxlint-disable-next-line no-control-regex -- plain ASCII has no accents, and is most of what a search reads
  if (/^[\x00-\x7f]*$/.test(lower)) return lower;
  return lower.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
}

/** "Contains" across any value, ignoring case and accents, used by the quick search. */
export function matchGlobal(cellValue: unknown, search: string): boolean {
  const needle = toSearchText(search.trim());
  if (!needle) return true;
  return toSearchText(toText(cellValue)).includes(needle);
}
