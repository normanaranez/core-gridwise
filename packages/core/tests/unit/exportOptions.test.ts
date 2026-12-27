import { exportCsv, toCsv, toCsvField } from '../../src/features/export/exportCsv';
import { exportExcel, toExcelColumns, toExcelRows, toSheetName } from '../../src/features/export/exportExcel';
import { filterSelected, mergeExportOptions, pickExportColumns } from '../../src/features/export/exportOptions';
import type { ExportTable } from '../../src/features/export/exportModel';

const table = (rows: ExportTable['rows'], width = 150): ExportTable => ({
  headerRows: [[{ label: 'Name', span: 1 }, { label: 'Net, total', span: 1 }]],
  columns: [
    { id: 'name', label: 'Name', width },
    { id: 'net', label: 'Net, total', width },
  ],
  rows,
});

/** The parts of a file downloaded while `run` works. */
async function downloaded(run: () => void | Promise<void>) {
  const blobs: Blob[] = [];
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: (b: Blob) => (blobs.push(b), 'blob:test') });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: () => undefined });
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
  await run();
  click.mockRestore();
  return blobs[0] as Blob;
}

describe('CSV delimiter and decimal', () => {
  it('separates with the chosen delimiter, in headers and rows', () => {
    expect(toCsv(table([['Ada', 12.5]]), true, { delimiter: ';' })).toBe('Name;Net, total\r\nAda;12.5');
    expect(toCsv(table([['Ada', 12.5]]), false, { delimiter: '\t' })).toBe('Ada\t12.5');
  });

  it('quotes text that has the delimiter in it, and only that delimiter', () => {
    expect(toCsvField('a;b', { delimiter: ';' })).toBe('"a;b"');
    expect(toCsvField('a,b', { delimiter: ';' })).toBe('a,b');
    expect(toCsvField('a\tb', { delimiter: '\t' })).toBe('"a\tb"');
    expect(toCsvField('a;b')).toBe('a;b');
  });

  it('writes numbers with a decimal comma and leaves text alone', () => {
    const format = { delimiter: ';', decimal: ',' } as const;
    expect(toCsvField(-1234.5, format)).toBe('-1234,5');
    expect(toCsvField(7, format)).toBe('7');
    expect(toCsvField('v1.5', format)).toBe('v1.5');
    expect(toCsv(table([['1.5', 1.5]]), false, format)).toBe('1.5;1,5');
  });

  it('quotes a decimal comma when commas also separate the fields', () => {
    expect(toCsvField(1.5, { decimal: ',' })).toBe('"1,5"');
  });

  it('changes nothing without options', () => {
    const t = table([['Hopper, RDML', 1.5]]);
    expect(toCsv(t)).toBe('Name,"Net, total"\r\n"Hopper, RDML",1.5');
    expect(toCsv(t, true, { delimiter: undefined, decimal: undefined })).toBe(toCsv(t));
  });

  it('reaches the downloaded file', async () => {
    const blob = await downloaded(() => exportCsv(table([['Ada', 1.5]]), 'x', false, { delimiter: ';', decimal: ',' }));
    expect((await blob.text()).replace(/^\uFEFF/, '')).toBe('Ada;1,5');
  });
});

describe('toSheetName', () => {
  it('keeps a valid name', () => {
    expect(toSheetName('Orders 2026')).toBe('Orders 2026');
  });

  it("changes what Excel doesn't accept", () => {
    expect(toSheetName('Q1/Q2: [net]*?\\')).toBe('Q1 Q2 net');
    expect(toSheetName("'quoted'")).toBe('quoted');
    expect(toSheetName('x'.repeat(40))).toBe('x'.repeat(31));
    expect(toSheetName(`${'x'.repeat(30)}'y`)).toBe('x'.repeat(30));
  });

  it('never cuts a character in half', () => {
    expect(toSheetName(`${'x'.repeat(30)}😀`)).toBe('x'.repeat(30));
  });

  it("leaves the writer's own name when nothing usable is left", () => {
    expect(toSheetName(undefined)).toBeUndefined();
    expect(toSheetName('')).toBeUndefined();
    expect(toSheetName(' /?* ')).toBeUndefined();
    expect(toSheetName('History')).toBeUndefined();
  });

  it('writes a file for any name', async () => {
    for (const name of ['A & B <c>', '[a]/b', 'x'.repeat(99), "'", undefined]) {
      const blob = await downloaded(() => exportExcel(table([['Ada', 1]]), 'x', true, name));
      expect(blob.size, String(name)).toBeGreaterThan(0);
    }
  });
});

describe('dates with a time in Excel', () => {
  it('shows the time, and only the day for a date without one', () => {
    const [row] = toExcelRows({ headerRows: [], columns: [], rows: [[new Date(2026, 2, 15, 14, 30), new Date(2026, 2, 15)]] });
    expect(row).toEqual([
      { value: new Date('2026-03-15T14:30:00.000Z'), type: Date, format: 'yyyy-mm-dd hh:mm' },
      { value: new Date('2026-03-15T00:00:00.000Z'), type: Date, format: 'yyyy-mm-dd' },
    ]);
  });

  it('makes a narrow column wide enough for the time, or Excel shows ####', () => {
    const at = new Date(2026, 2, 15, 14, 30);
    expect(toExcelColumns(table([['Ada', at]], 70))).toEqual([{ width: 10 }, { width: 17 }]);
    expect(toExcelColumns(table([['Ada', new Date(2026, 2, 15)]], 70))).toEqual([{ width: 10 }, { width: 10 }]);
    expect(toExcelColumns(table([['Ada', at]], 210))).toEqual([{ width: 30 }, { width: 30 }]);
  });
});

describe('mergeExportOptions', () => {
  it('fills in the defaults, and the options given win', () => {
    expect(mergeExportOptions({ format: 'csv', fileName: 'mine' }, { fileName: 'orders', csvDelimiter: ';' })).toEqual({
      format: 'csv',
      fileName: 'mine',
      csvDelimiter: ';',
    });
  });

  it('treats an undefined option as not given', () => {
    expect(mergeExportOptions({ format: 'csv', fileName: undefined }, { fileName: 'orders' }).fileName).toBe('orders');
  });

  it("doesn't take the format or the rows from the defaults: those only preselect the menu", () => {
    expect(mergeExportOptions({ format: 'csv' }, { format: 'xlsx', scope: 'selected' })).toEqual({ format: 'csv' });
  });

  it('works without defaults', () => {
    expect(mergeExportOptions({ format: 'xlsx', scope: 'all' }, undefined)).toEqual({ format: 'xlsx', scope: 'all' });
  });
});

describe('pickExportColumns', () => {
  const col = (id: string, exportable?: boolean) => ({ id, columnDef: { meta: exportable === undefined ? undefined : { exportable } } });
  const [a, b, hidden, secret] = [col('a'), col('b', true), col('hidden'), col('secret', false)];
  const all = [a, b, hidden, secret];

  it('takes the columns on screen when no ids are given, without the ones not to export', () => {
    expect(pickExportColumns([b, secret, a], all, undefined)).toEqual([b, a]);
  });

  it('takes the ids in their order, hidden columns too', () => {
    expect(pickExportColumns([a, b], all, ['hidden', 'a'])).toEqual([hidden, a]);
  });

  it('skips unknown ids, repeats and columns with exportable: false', () => {
    expect(pickExportColumns([a, b], all, ['nope', 'b', 'secret', 'b'])).toEqual([b]);
  });
});

describe('filterSelected', () => {
  const rows = [{ id: '1' }, { id: '2' }, { id: '3' }];

  it('drops the rows unticked after "select all"', () => {
    expect(filterSelected(rows, { mode: 'all', excludedIds: ['2'] }, (r) => r.id)).toEqual([{ id: '1' }, { id: '3' }]);
  });

  it('keeps only the ticked rows otherwise', () => {
    expect(filterSelected(rows, { mode: 'some', selectedIds: ['2'] }, (r) => r.id)).toEqual([{ id: '2' }]);
  });
});
