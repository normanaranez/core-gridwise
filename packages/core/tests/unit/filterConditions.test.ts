import {
  configsEqual,
  createDefaultConfig,
  isFilterEmpty,
  matchDate,
  matchFilter,
  matchNumber,
  matchText,
  normalizeFilter,
  sanitizeConfig,
  type ColumnFilterValue,
  type DateFilterValue,
  type NumberFilterValue,
  type TextFilterValue,
} from '../../src';
import { makeDefaults } from '../fixtures';

const above10 = { op: 'greaterThan', value: 10 } as const;
const below50 = { op: 'lessThan', value: 50 } as const;
const between: NumberFilterValue = { kind: 'number', ...above10, join: 'and', more: [below50] };
const outside: NumberFilterValue = { kind: 'number', op: 'lessThan', value: 10, join: 'or', more: [{ op: 'greaterThan', value: 50 }] };
/** A value as it may come out of storage. */
const stored = (v: unknown) => v as ColumnFilterValue;

describe('filters with several conditions', () => {
  it('numbers: and needs every condition, or needs one', () => {
    expect([5, 10, 30, 50, 60].filter((n) => matchNumber(n, between))).toEqual([30]);
    expect([5, 10, 30, 50, 60].filter((n) => matchNumber(n, outside))).toEqual([5, 60]);
  });

  it('text: and needs every condition, or needs one', () => {
    const words = ['Sales', 'Tech', 'Tech Sales', 'Legal'];
    const filter = (join: 'and' | 'or'): TextFilterValue => ({ kind: 'text', op: 'contains', value: 'sales', join, more: [{ op: 'contains', value: 'tech' }] });
    expect(words.filter((w) => matchText(w, filter('and')))).toEqual(['Tech Sales']);
    expect(words.filter((w) => matchText(w, filter('or')))).toEqual(['Sales', 'Tech', 'Tech Sales']);
  });

  it('dates: and needs every condition, or needs one, with the same now for all', () => {
    const now = new Date(2024, 5, 15);
    const days = ['2024-01-01', '2024-06-14', '2024-06-15', '2024-12-31'];
    const and: DateFilterValue = { kind: 'date', op: 'after', value: '2024-01-01', join: 'and', more: [{ op: 'before', value: '2024-12-31' }] };
    const or: DateFilterValue = { kind: 'date', op: 'before', value: '2024-02-01', join: 'or', more: [{ op: 'today' }] };
    expect(days.filter((d) => matchDate(d, and, now))).toEqual(['2024-06-14', '2024-06-15']);
    expect(days.filter((d) => matchDate(d, or, now))).toEqual(['2024-01-01', '2024-06-15']);
  });

  it('matchFilter applies every condition of each kind', () => {
    expect(matchFilter(60, between)).toBe(false);
    expect(matchFilter('b', { kind: 'text', op: 'equals', value: 'a', join: 'or', more: [{ op: 'equals', value: 'b' }] })).toBe(true);
    expect(matchFilter('2024-03-01', { kind: 'date', op: 'after', value: '2024-01-01', join: 'and', more: [{ op: 'before', value: '2024-02-01' }] })).toBe(false);
  });

  it('three conditions share one join', () => {
    const or: NumberFilterValue = { kind: 'number', op: 'equals', value: 1, join: 'or', more: [{ op: 'equals', value: 2 }, { op: 'equals', value: 3 }] };
    expect([1, 2, 3, 4].filter((n) => matchNumber(n, or))).toEqual([1, 2, 3]);
    const and: NumberFilterValue = { ...between, more: [below50, { op: 'notEquals', value: 30 }] };
    expect([20, 30, 60].filter((n) => matchNumber(n, and))).toEqual([20]);
  });

  it('blank cells: "or blank" includes them, a plain "not equal" does not', () => {
    const not5: NumberFilterValue = { kind: 'number', op: 'notEquals', value: 5 };
    expect([5, 6, null].filter((n) => matchNumber(n, not5))).toEqual([6]);
    expect([5, 6, null].filter((n) => matchNumber(n, { ...not5, join: 'or', more: [{ op: 'blank' }] }))).toEqual([6, null]);
    expect(matchText('', { kind: 'text', op: 'equals', value: 'a', join: 'or', more: [{ op: 'blank' }] })).toBe(true);
  });

  it('skips an unfinished condition in any place, instead of letting every row through with or', () => {
    const last: NumberFilterValue = { kind: 'number', ...above10, join: 'or', more: [{ op: 'equals' }] };
    const first: NumberFilterValue = { kind: 'number', op: 'equals', join: 'or', more: [above10] };
    const middle: NumberFilterValue = { kind: 'number', ...above10, join: 'or', more: [{ op: 'equals', value: Number.NaN }, { op: 'equals', value: 1 }] };
    expect([1, 5, 20].filter((n) => matchNumber(n, last))).toEqual([20]);
    expect([1, 5, 20].filter((n) => matchNumber(n, first))).toEqual([20]);
    expect([1, 5, 20].filter((n) => matchNumber(n, middle))).toEqual([1, 20]);
    expect(matchText('x', { kind: 'text', op: 'contains', value: '', join: 'or', more: [{ op: 'equals', value: 'a' }] })).toBe(false);
    expect(matchDate('2024-01-01', { kind: 'date', op: 'on', join: 'or', more: [{ op: 'on', value: '2024-02-02' }] })).toBe(false);
  });

  it('matches everything when no condition is finished', () => {
    expect(matchNumber(1, { kind: 'number', op: 'equals', join: 'and', more: [{ op: 'lessThan' }] })).toBe(true);
    expect(matchNumber(null, { kind: 'number', op: 'equals', join: 'or', more: [{ op: 'lessThan' }] })).toBe(true);
  });

  it('joins with and when join is missing or unknown', () => {
    expect(matchFilter(60, { kind: 'number', ...above10, more: [below50] })).toBe(false);
    expect(matchFilter(60, stored({ kind: 'number', ...above10, join: 'xor', more: [below50] }))).toBe(false);
  });

  it.each([['a string', 'x'], ['null', null], ['an object', {}], ['bad entries', [null, 'x', 5, {}, { op: 'contains', value: 'a' }, { op: 'lessThan', value: '50' }]]])(
    'ignores a malformed more: %s',
    (_, more) => {
      expect(matchFilter(60, stored({ kind: 'number', ...above10, join: 'or', more }))).toBe(true);
      expect(matchFilter(5, stored({ kind: 'number', ...above10, join: 'or', more }))).toBe(false);
      expect(normalizeFilter(stored({ kind: 'number', ...above10, join: 'or', more }))).toEqual({ kind: 'number', ...above10 });
    },
  );

  it('ignores a text or date condition whose value is not text', () => {
    expect(matchFilter('abc', stored({ kind: 'text', op: 'contains', value: 'a', join: 'and', more: [{ op: 'contains', value: 5 }] }))).toBe(true);
    expect(matchFilter('2024-01-01', stored({ kind: 'date', op: 'on', value: '2024-01-01', join: 'and', more: [{ op: 'on', value: 5 }] }))).toBe(true);
  });

  it('skips a date that cannot be read, in any place', () => {
    const good = { op: 'on', value: '2024-01-01' } as const;
    const bad = { op: 'on', value: 'garbage' } as const;
    for (const filter of [{ kind: 'date', ...good, join: 'or', more: [bad] }, { kind: 'date', ...bad, join: 'or', more: [good] }] as DateFilterValue[]) {
      expect(['2024-01-01', '2024-05-05', null].filter((d) => matchDate(d, filter))).toEqual(['2024-01-01']);
      expect(normalizeFilter(filter)).toStrictEqual({ kind: 'date', ...good });
    }
  });

  it.each([
    ['an unknown op', { op: 'foo', value: 1 }],
    ['no op', { value: 1 }],
    ['a null value', { op: 'greaterThan', value: null }],
  ])('skips a malformed first condition when there are more: %s', (_, first) => {
    const filter = stored({ kind: 'number', ...first, join: 'or', more: [{ op: 'greaterThan', value: 50 }] });
    expect([1, 60, null].filter((n) => matchFilter(n, filter))).toEqual([60]);
    expect(normalizeFilter(filter)).toStrictEqual({ kind: 'number', op: 'greaterThan', value: 50 });
  });

  it('a first text condition whose value is not text does not throw when there are more', () => {
    expect(matchFilter('abc', stored({ kind: 'text', op: 'contains', value: 5, join: 'or', more: [{ op: 'contains', value: 'a' }] }))).toBe(true);
  });

  it('a between whose end is NaN means the same after it is saved as JSON', () => {
    const filter: NumberFilterValue = { kind: 'number', op: 'between', value: 50, valueTo: Number.NaN };
    const reloaded = JSON.parse(JSON.stringify(filter)) as NumberFilterValue;
    expect([10, 50, 60].filter((n) => matchNumber(n, filter))).toEqual([50, 60]);
    expect([10, 50, 60].filter((n) => matchNumber(n, reloaded))).toEqual([50, 60]);
  });

  it('isFilterEmpty is false when any condition is finished', () => {
    expect(isFilterEmpty({ kind: 'number', op: 'equals', join: 'and', more: [below50] })).toBe(false);
    expect(isFilterEmpty({ kind: 'text', op: 'contains', value: '', join: 'and', more: [{ op: 'notBlank' }] })).toBe(false);
    expect(isFilterEmpty({ kind: 'number', op: 'equals', join: 'and', more: [{ op: 'equals' }] })).toBe(true);
    expect(isFilterEmpty({ kind: 'number', op: 'equals', more: 'x' })).toBe(true);
  });
});

describe('normalizeFilter', () => {
  it.each<ColumnFilterValue>([
    { kind: 'number', op: 'equals', value: 5 },
    { kind: 'text', op: 'blank' },
    { kind: 'date', op: 'between', value: '2024-01-01', valueTo: undefined },
    { kind: 'set', values: [] },
    between,
    outside,
  ])('returns the same object when nothing changes: %j', (filter) => {
    expect(normalizeFilter(filter)).toBe(filter);
  });

  it('returns undefined when no condition is finished', () => {
    expect(normalizeFilter({ kind: 'number', op: 'greaterThan' })).toBeUndefined();
    expect(normalizeFilter({ kind: 'text', op: 'contains', value: '', join: 'or', more: [{ op: 'equals', value: '' }] })).toBeUndefined();
  });

  it('drops unfinished conditions, and join and more with the last of them', () => {
    expect(normalizeFilter({ ...between, more: [{ op: 'equals' }] })).toStrictEqual({ kind: 'number', ...above10 });
    expect(normalizeFilter({ ...between, more: [{ op: 'equals' }, below50] })).toStrictEqual(between);
    expect(normalizeFilter({ kind: 'number', ...above10, join: 'or', more: [] })).toStrictEqual({ kind: 'number', ...above10 });
    expect(normalizeFilter({ kind: 'number', ...above10, join: 'or' })).toStrictEqual({ kind: 'number', ...above10 });
  });

  it('puts the next finished condition first when the first is unfinished', () => {
    expect(normalizeFilter({ kind: 'number', op: 'equals', valueTo: 9, join: 'or', more: [below50] })).toStrictEqual({ kind: 'number', ...below50 });
    expect(normalizeFilter({ kind: 'number', op: 'equals', join: 'or', more: [above10, below50] })).toStrictEqual({ kind: 'number', ...above10, join: 'or', more: [below50] });
  });

  it('sets a missing or unknown join to and', () => {
    expect(normalizeFilter({ kind: 'number', ...above10, more: [below50] })).toStrictEqual(between);
    expect(normalizeFilter(stored({ ...between, join: 'xor' }))).toStrictEqual(between);
  });

  it('never changes its input', () => {
    const input: NumberFilterValue = { kind: 'number', op: 'equals', more: [above10, { op: 'equals' }] };
    const copy = structuredClone(input);
    normalizeFilter(input);
    expect(input).toEqual(copy);
  });
});

describe('sanitizeConfig with several conditions', () => {
  const filters = (columnFilters: unknown[]) => sanitizeConfig({ columnFilters }, makeDefaults()).columnFilters;

  it('keeps them through a round trip', () => {
    const config = createDefaultConfig(makeDefaults(), { columnFilters: [{ id: 'age', value: between }] });
    expect(config.columnFilters).toEqual([{ id: 'age', value: between }]);
    expect(configsEqual(sanitizeConfig(JSON.parse(JSON.stringify(config)), makeDefaults()), config)).toBe(true);
  });

  it('cleans up a stored filter that has join or more', () => {
    expect(filters([{ id: 'age', value: { ...between, more: [{ op: 'equals' }] } }])).toStrictEqual([{ id: 'age', value: { kind: 'number', ...above10 } }]);
    expect(filters([{ id: 'age', value: { kind: 'number', op: 'equals', more: 'x' } }])).toEqual([]);
  });

  it('passes every other value through untouched, unfinished ones and those of custom filters included', () => {
    const values = [{ kind: 'number', op: 'equals' }, { kind: 'custom', more: [1] }, 'text', null];
    for (const value of values) expect(filters([{ id: 'age', value }])[0]?.value).toBe(value);
  });
});
