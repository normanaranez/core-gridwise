import type { Cell, Row } from 'write-excel-file/browser';
import type { ExportCellValue } from '../../types.js';
import { downloadBlob, type ExportTable } from './exportModel.js';

/** The writer reads a date's UTC parts, so give it one whose UTC parts are the local ones. */
function asUtc(d: Date): Date {
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds()));
}

/** A date whose local time isn't midnight. */
const hasTime = (d: Date) => !!(d.getHours() || d.getMinutes() || d.getSeconds() || d.getMilliseconds());

function toCell(value: ExportCellValue): Cell {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return { value, type: Number };
  if (typeof value === 'boolean') return { value, type: Boolean };
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return { value: asUtc(value), type: Date, format: hasTime(value) ? 'yyyy-mm-dd hh:mm' : 'yyyy-mm-dd' };
  }
  return { value: String(value), type: String };
}

/** Rows for the sheet: grouped headers become merged (column-spanning) cells. */
export function toExcelRows(table: ExportTable, includeHeaders = true): Row[] {
  const rows: Row[] = [];
  if (includeHeaders) {
    for (const headerRow of table.headerRows) {
      const row: Row = [];
      for (const h of headerRow) {
        row.push({ value: h.label, type: String, fontWeight: 'bold', columnSpan: h.span, align: h.span > 1 ? 'center' : 'left' });
        for (let i = 1; i < h.span; i++) row.push(null);
      }
      rows.push(row);
    }
  }
  for (const r of table.rows) rows.push(r.map(toCell));
  return rows;
}

/** Column widths in characters. A date and time needs 17: Excel shows #### when a date doesn't fit. */
export function toExcelColumns(table: ExportTable): { width: number }[] {
  return table.columns.map((c, i) => {
    const min = table.rows.some((r) => r[i] instanceof Date && hasTime(r[i])) ? 17 : 8;
    return { width: Math.max(min, Math.round(c.width / 7)) };
  });
}

/** A name Excel accepts for a sheet, or `undefined` (the writer's own name) when nothing usable is left. */
export function toSheetName(name: string | undefined): string | undefined {
  const usable = (text: string) => text.replace(/^[\s']+|[\s']+$/g, '');
  // oxlint-disable-next-line no-control-regex
  const text = usable((name ?? '').replace(/[[\]:*?/\\\s\u0000-\u001f]+/g, ' '));
  // Cut at Excel's 31 characters, but never through a surrogate pair.
  const cut = usable(text.slice(0, 31).replace(/[\ud800-\udbff]$/, ''));
  // Excel keeps "History" for itself.
  return cut && cut.toLowerCase() !== 'history' ? cut : undefined;
}

/** Writes an .xlsx file. The Excel writer is loaded on first use. */
export async function exportExcel(table: ExportTable, fileName: string, includeHeaders = true, sheetName?: string): Promise<void> {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  const blob = await writeXlsxFile(toExcelRows(table, includeHeaders), {
    columns: toExcelColumns(table),
    sheet: toSheetName(sheetName),
    stickyRowsCount: includeHeaders ? table.headerRows.length : 0,
  }).toBlob();
  downloadBlob(blob, fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`);
}
