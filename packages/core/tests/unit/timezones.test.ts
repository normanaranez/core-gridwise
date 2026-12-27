import { afterEach, describe, expect, it } from 'vitest';
import { getCopyValue } from '../../src/features/export/buildExportTable';
import { toCsvField } from '../../src/features/export/exportCsv';
import { toExcelRows } from '../../src/features/export/exportExcel';
import { toTsvField } from '../../src/features/range/clipboard';

const original = process.env.TZ;
afterEach(() => {
  if (original === undefined) delete process.env.TZ;
  else process.env.TZ = original;
});

// East of UTC, local midnight is still the day before in UTC, so `toISOString()` gives the wrong day.
describe.each(['Asia/Manila', 'Europe/Berlin', 'UTC', 'America/New_York', 'Pacific/Kiritimati'])('dates in %s', (tz) => {
  const day = () => {
    process.env.TZ = tz;
    return new Date(2026, 2, 15);
  };

  it('copies the day the grid shows', () => {
    expect(getCopyValue(day(), {}, undefined)).toBe('2026-03-15');
    expect(getCopyValue(new Date(day().getTime() + 23 * 3600_000), {}, undefined)).toBe('2026-03-15');
    expect(toTsvField(day())).toBe('2026-03-15');
  });

  it('writes a date without a time to CSV as that day', () => {
    expect(toCsvField(day())).toBe('2026-03-15');
  });

  it('writes a date with a time to CSV as the exact moment', () => {
    const at = new Date(day().getTime() + 90 * 60_000);
    expect(toCsvField(at)).toBe(at.toISOString());
  });

  it('gives Excel the local date and time, which its writer reads as UTC', () => {
    day();
    const [row] = toExcelRows({ headerRows: [], columns: [], rows: [[new Date(2026, 2, 15), new Date(2026, 2, 15, 13, 45)]] }, false);
    expect(row).toEqual([
      { value: new Date('2026-03-15T00:00:00.000Z'), type: Date, format: 'yyyy-mm-dd' },
      { value: new Date('2026-03-15T13:45:00.000Z'), type: Date, format: 'yyyy-mm-dd hh:mm' },
    ]);
  });
});

it('writes an invalid date as a blank instead of failing the copy or export', () => {
  const bad = new Date(Number.NaN);
  expect(getCopyValue(bad, {}, undefined)).toBe('');
  expect(toCsvField(bad)).toBe('');
  expect(toTsvField(bad)).toBe('');
  expect(toExcelRows({ headerRows: [], columns: [], rows: [[bad]] }, false)).toEqual([[null]]);
});
