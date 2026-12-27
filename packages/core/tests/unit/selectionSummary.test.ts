import { describe, expect, test } from 'vitest';
import { de, en, selectionSummaryTexts, summarizeSelection, type GridColumnMeta, type SummaryColumn, type SummaryRow } from '../../src';

type Data = Record<string, unknown>;
const row = (original: Data, over: Partial<SummaryRow> = {}): SummaryRow => ({
  original,
  subRows: [],
  getIsGrouped: () => false,
  getValue: (id) => original[id],
  ...over,
});
const column = (id: string, meta?: GridColumnMeta): SummaryColumn => ({ id, columnDef: meta ? { meta } : {} });
const area = (minRowIndex: number, maxRowIndex: number, minColumnIndex: number, maxColumnIndex: number) => ({ minRowIndex, maxRowIndex, minColumnIndex, maxColumnIndex });

/** Everything in `values`, as one column. */
const ofValues = (values: unknown[], meta?: GridColumnMeta) =>
  summarizeSelection([area(0, values.length - 1, 0, 0)], values.map((v) => row({ a: v })), [column('a', meta)]);
const textsOf = (values: unknown[], meta?: GridColumnMeta, locale = en) => selectionSummaryTexts(ofValues(values, meta), locale);

describe('summarizeSelection', () => {
  test('sums up the numbers in the range', () => {
    expect(ofValues([4, 1, 7])).toMatchObject({ count: 3, sum: 12, average: 4, min: 1, max: 7 });
  });

  test('blank cells are not counted; text is, but not in the numbers', () => {
    expect(ofValues([2, null, undefined, '', 'x', 4, 0])).toMatchObject({ count: 4, sum: 6, average: 2, min: 0, max: 4 });
  });

  test('numbers that are text, true, NaN and Infinity are not numbers here', () => {
    expect(ofValues(['5', true, Number.NaN, Number.POSITIVE_INFINITY, 3])).toMatchObject({ count: 5, sum: 3, average: 3, min: 3, max: 3 });
  });

  test('without numbers there is only a count', () => {
    expect(ofValues(['a', 'b'])).toMatchObject({ count: 2, sum: null, average: null, min: null, max: null });
  });

  test('sums have no rounding errors, and large whole numbers stay exact', () => {
    expect(ofValues([0.1, 0.2])).toMatchObject({ sum: 0.3, average: 0.15 });
    expect(ofValues([9007199254740990, 1])).toMatchObject({ sum: 9007199254740991 });
  });

  test('dates have an earliest and a latest, as they were given', () => {
    const [a, b] = [new Date(2026, 2, 1), new Date(2025, 5, 9)];
    expect(ofValues([a, b])).toMatchObject({ count: 2, sum: null, min: b, max: a });
    expect(ofValues(['2026-03-01', '2025-06-09'])).toMatchObject({ sum: null, min: '2025-06-09', max: '2026-03-01' });
  });

  test('numbers win over dates, as in group rows', () => {
    expect(ofValues([new Date(2026, 2, 1), 5])).toMatchObject({ count: 2, min: 5, max: 5 });
  });

  const rows = [row({ a: 1, b: 10 }), row({ a: 2, b: 20 }), row({ a: 3, b: 30 })];
  const columns = [undefined, column('a'), column('b')];

  test('several ranges count together, and nothing outside them', () => {
    expect(summarizeSelection([area(0, 0, 1, 1), area(2, 2, 2, 2)], rows, columns)).toMatchObject({ count: 2, sum: 31 });
  });

  test("the grid's own columns, columns without cell selection and missing rows are left out", () => {
    expect(summarizeSelection([area(0, 9, 0, 2)], rows, columns)).toMatchObject({ count: 6, sum: 66 });
    const off = [undefined, column('a'), { id: 'b', columnDef: { enableCellSelection: false } }];
    expect(summarizeSelection([area(0, 2, 0, 2)], rows, off)).toMatchObject({ count: 3, sum: 6 });
  });

  test('totals are not counted on top of what they add up', () => {
    const total = { aggregation: 'sum' } satisfies GridColumnMeta;
    const data = [
      row({ a: 100 }, { getIsGrouped: () => true }),
      row({ __dgServer: 'group', a: 100 }),
      row({ a: 100, b: 5 }, { subRows: [{}] }),
      row({ a: 1, b: 1 }),
    ];
    expect(summarizeSelection([area(0, 3, 0, 1)], data, [column('a', total), column('b')])).toMatchObject({ count: 3, sum: 7 });
  });

  test('grid rows without the grouping feature work too', () => {
    const { getIsGrouped: _, ...plain } = row({ a: 3 });
    expect(summarizeSelection([area(0, 0, 0, 0)], [plain], [column('a')])).toMatchObject({ sum: 3 });
  });

  test('a large selection does not overflow the stack', () => {
    expect(ofValues(Array.from({ length: 200_000 }, () => 1))).toMatchObject({ count: 200_000, sum: 200_000 });
  });
});

describe('selectionSummaryTexts', () => {
  test('reads as in Excel: average, count, minimum, maximum, sum', () => {
    expect(textsOf([1000, 2000])).toEqual(['Average: 1,500', 'Count: 2', 'Min: 1,000', 'Max: 2,000', 'Sum: 3,000']);
    expect(textsOf([1000, 2000], undefined, de)).toEqual(['Mittelwert: 1.500', 'Anzahl: 2', 'Min.: 1.000', 'Max.: 2.000', 'Summe: 3.000']);
  });

  test('text has only a count, dates also a first and last, blanks nothing', () => {
    expect(textsOf(['a', 'b'])).toEqual(['Count: 2']);
    expect(textsOf([new Date(2026, 2, 1), new Date(2026, 2, 3)])).toEqual(['Count: 2', 'Min: Mar 1, 2026', 'Max: Mar 3, 2026']);
    expect(textsOf([null, ''])).toEqual([]);
  });

  test("numbers from one column use that column's format", () => {
    const meta: GridColumnMeta = { valueFormatter: (v) => `$${String(v)}` };
    expect(textsOf([1, 3], meta)).toEqual(['Average: $2', 'Count: 2', 'Min: $1', 'Max: $3', 'Sum: $4']);
  });

  test('a text column beside it changes nothing; a second column with numbers does', () => {
    const rows = [row({ a: 1, b: 'x', c: 2 })];
    const columns = [column('a', { valueFormatter: (v) => `$${String(v)}` }), column('b'), column('c')];
    expect(selectionSummaryTexts(summarizeSelection([area(0, 0, 0, 1)], rows, columns), en)).toContain('Sum: $1');
    expect(selectionSummaryTexts(summarizeSelection([area(0, 0, 0, 2)], rows, columns), en)).toContain('Sum: 3');
  });

  test('date strings from several columns still read as dates', () => {
    const rows = [row({ a: '2026-03-01', b: '2026-03-03' })];
    const texts = selectionSummaryTexts(summarizeSelection([area(0, 0, 0, 1)], rows, [column('a'), column('b')]), en);
    expect(texts).toEqual(['Count: 2', 'Min: Mar 1, 2026', 'Max: Mar 3, 2026']);
  });
});
