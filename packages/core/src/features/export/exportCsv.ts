import { dateToText } from '../../core/dates.js';
import type { ExportCellValue, ExportOptions } from '../../types.js';
import { downloadBlob, type ExportTable } from './exportModel.js';

/** How a CSV file separates its fields and writes decimals: `,` and `.` unless set. */
export interface CsvFormat {
  delimiter?: ExportOptions['csvDelimiter'];
  decimal?: ExportOptions['csvDecimal'];
}

export function toCsvField(value: ExportCellValue | string, { delimiter = ',', decimal = '.' }: CsvFormat = {}): string {
  if (value === null || value === undefined) return '';
  let text = value instanceof Date ? dateToText(value) : String(value);
  if (typeof value === 'number') text = text.replace('.', decimal);
  // Spreadsheets run text starting with = + - @ (or a tab/CR) as a formula
  // ("CSV injection"); a leading apostrophe makes it plain text. Numbers are left alone.
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(value)) text = `'${text}`;
  return text.includes(delimiter) || /["\n\r]/.test(text) || /^\s|\s$/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * CSV text. Group header rows are flattened: a group label is repeated over
 * each column it spans, so every row has the same number of fields.
 */
export function toCsv(table: ExportTable, includeHeaders = true, format: CsvFormat = {}): string {
  const { delimiter = ',' } = format;
  const lines: string[] = [];
  if (includeHeaders) {
    for (const row of table.headerRows) {
      lines.push(row.flatMap((h) => Array.from({ length: h.span }, () => toCsvField(h.label, format))).join(delimiter));
    }
  }
  for (const row of table.rows) lines.push(row.map((value) => toCsvField(value, format)).join(delimiter));
  return lines.join('\r\n');
}

export function exportCsv(table: ExportTable, fileName: string, includeHeaders = true, format?: CsvFormat): void {
  // BOM so Excel opens UTF-8 correctly.
  const blob = new Blob(['﻿', toCsv(table, includeHeaders, format)], { type: 'text/csv;charset=utf-8' });
  downloadBlob(blob, fileName.endsWith('.csv') ? fileName : `${fileName}.csv`);
}
