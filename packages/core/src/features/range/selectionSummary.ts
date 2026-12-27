import { formatValue } from '../../core/format.js';
import type { CellSelectionBounds, GridColumnMeta } from '../../types.js';
import { toTime } from '../grouping/aggregations.js';
import { isServerNode } from '../grouping/serverGroups.js';
import type { GridLocale } from '../i18n/locales/en.js';

/** The part of a table row the summary reads. */
export interface SummaryRow {
  original: unknown;
  subRows: ArrayLike<unknown>;
  getIsGrouped?: () => boolean;
  getValue: (columnId: string) => unknown;
}

/** The part of a table column the summary reads. */
export interface SummaryColumn {
  id: string;
  columnDef: { enableCellSelection?: boolean; meta?: GridColumnMeta };
}

/** What the selected cells add up to. */
export interface SelectionSummary {
  /** Cells that aren't blank. */
  count: number;
  /** Null without numbers, as is `average`. */
  sum: number | null;
  average: number | null;
  /** The smallest number, or without numbers the earliest date, as it was given. */
  min: unknown;
  max: unknown;
  /** How to format the values: the column's `meta`, when they all come from one column. */
  meta: GridColumnMeta | undefined;
}

/** Without the binary rounding error (0.1 + 0.2 is 0.3). Whole numbers are exact already. */
const tidy = (n: number): number => (Number.isSafeInteger(n) ? n : Number(n.toPrecision(15)));

/**
 * Sums up the cells in `bounds`, whose indexes point into `rows` and `columns`. Leave a column `undefined` to
 * skip it. Group rows and a tree parent's total aren't counted: they add up cells that may be selected too.
 */
export function summarizeSelection(
  bounds: readonly CellSelectionBounds[],
  rows: readonly SummaryRow[],
  columns: ReadonlyArray<SummaryColumn | undefined>,
): SelectionSummary {
  let count = 0;
  let numbers = 0;
  let sum = 0;
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  let first: unknown = null;
  let last: unknown = null;
  let firstTime = Number.POSITIVE_INFINITY;
  let lastTime = Number.NEGATIVE_INFINITY;
  const numberColumns = new Set<SummaryColumn>();
  const dateColumns = new Set<SummaryColumn>();

  for (const b of bounds) {
    for (let r = b.minRowIndex; r <= b.maxRowIndex; r++) {
      const row = rows[r];
      if (!row || row.getIsGrouped?.() || isServerNode(row.original)) continue;
      for (let c = b.minColumnIndex; c <= b.maxColumnIndex; c++) {
        const column = columns[c];
        if (!column || column.columnDef.enableCellSelection === false) continue;
        if (row.subRows.length > 0 && column.columnDef.meta?.aggregation !== undefined) continue;
        const value = row.getValue(column.id);
        if (value === null || value === undefined || value === '') continue;
        count++;
        if (typeof value === 'number' && Number.isFinite(value)) {
          numbers++;
          sum += value;
          if (value < min) min = value;
          if (value > max) max = value;
          numberColumns.add(column);
        } else if (numbers === 0) {
          const time = toTime(value);
          if (Number.isNaN(time)) continue;
          if (time < firstTime) [first, firstTime] = [value, time];
          if (time > lastTime) [last, lastTime] = [value, time];
          dateColumns.add(column);
        }
      }
    }
  }

  const sources = [...(numbers ? numberColumns : dateColumns)];
  const meta = sources.length === 1 ? sources[0]?.columnDef.meta : numbers ? undefined : ({ dataType: 'date' } as const);
  return numbers
    ? { count, sum: tidy(sum), average: tidy(sum / numbers), min, max, meta }
    : { count, sum: null, average: null, min: first, max: last, meta };
}

/** The summary in words, in Excel's order; empty when every selected cell is blank. */
export function selectionSummaryTexts(summary: SelectionSummary, locale: GridLocale): string[] {
  const { count, sum, average, min, max, meta } = summary;
  if (!count) return [];
  const show = (value: unknown, text: (value: string) => string) =>
    value === null ? [] : [text(formatValue(value, undefined, meta, locale.code))];
  return [
    ...show(average, locale.selectionAverage),
    locale.selectionCount(count),
    ...show(min, locale.selectionMin),
    ...show(max, locale.selectionMax),
    ...show(sum, locale.selectionSum),
  ];
}
