import { describe, expect, test } from 'vitest';
import { ar, de, en, es, fr, ja, mergeLocale, type GridLocale } from '../../src';

const locales = { de, fr, es, ja, ar };

/** Texts that are rightly the same as in English. */
const SAME: Record<string, string[]> = {
  de: ['detailColumn', 'filter'],
  fr: ['filterOperator', 'pagination', 'total'],
  es: ['renderError', 'total'],
  ja: [],
  ar: [],
};

/** Texts with values that are rightly the same as in English. */
const SAME_CALLS: Record<string, string[]> = {
  de: ['filterJoined'],
  fr: ['filterConditionNumber', 'filterJoined'],
  es: ['filterJoined'],
  ja: ['filterJoined'],
  ar: ['filterJoined'],
};

/** Every function in the locale with arguments that must show up in its text. */
const CALLS: { [K in keyof GridLocale as GridLocale[K] extends (...args: never[]) => string ? K : never]: Parameters<Extract<GridLocale[K], (...args: never[]) => string>>[] } = {
  rowsCount: [[7, undefined], [7, 9]],
  exportProgress: [[7], [7, 9]],
  columnName: [['Xy']],
  columnMenu: [['Xy']],
  resizeColumn: [['Xy']],
  dragColumn: [['Xy']],
  selectAllAcrossPages: [[undefined], [9]],
  allRowsSelected: [[undefined], [9]],
  rowsSelected: [[7]],
  showColumn: [['Xy']],
  editCell: [['Xy']],
  editInvalid: [['Xy']],
  pasteSkipped: [[7]],
  cellsCleared: [[7]],
  cellsFilled: [[7]],
  rowDragStart: [['Xy']],
  rowDragOver: [['Xy', 'before', 'Zw'], ['Xy', 'after', 'Zw'], ['Xy', 'inside', 'Zw']],
  rowDrop: [['Xy', 'before', 'Zw'], ['Xy', 'after', 'Zw'], ['Xy', 'inside', 'Zw']],
  rowDragCancel: [['Xy']],
  detailPanel: [[7]],
  groupRowCount: [[7]],
  filterConditionNumber: [[2]],
  filterJoined: [['Xy', 'Qu', 'Zw']],
  selectionAverage: [['Xy']],
  selectionCount: [[7]],
  selectionMin: [['Xy']],
  selectionMax: [['Xy']],
  selectionSum: [['Xy']],
  filterByValue: [['Xy']],
  pageStatus: [[7], [7, 9]],
  pageRange: [[7, 8], [7, 8, 9]],
  groupByColumn: [['Xy']],
  groupChipPickedUp: [['Xy']],
  groupChipMoved: [['Xy', 7, 9]],
  groupChipOutside: [['Xy']],
  groupChipDropped: [['Xy', 7, 9]],
  groupChipRemoved: [['Xy']],
  groupChipCancelled: [['Xy']],
  columnDragPickedUp: [['Xy']],
  columnDragOver: [['Xy', 'Zw']],
  columnDragOverGroupPanel: [['Xy']],
  columnDragOutsideGroup: [['Xy']],
  columnDragNoTarget: [['Xy']],
  columnDropped: [['Xy', 'Zw']],
  columnDroppedOnGroupPanel: [['Xy']],
  columnDragCancelled: [['Xy']],
};
const functionNames = Object.keys(en).filter((k) => typeof en[k as keyof GridLocale] === 'function');
const call = (t: GridLocale, name: string, args: unknown[]) => (t[name as keyof GridLocale] as (...a: unknown[]) => string)(...args);

test('the calls below cover every function in the locale', () => {
  expect(Object.keys(CALLS).sort()).toEqual(functionNames.sort());
});

describe.each(Object.entries(locales))('%s', (name, locale) => {
  test('has every text English has, and no others', () => {
    expect(Object.keys(locale).sort()).toEqual(Object.keys(en).sort());
    expect(Object.keys(locale.shortcutLabels).sort()).toEqual(Object.keys(en.shortcutLabels).sort());
  });

  test('every text is translated', () => {
    const texts = (t: GridLocale) =>
      Object.entries({ ...t, ...Object.fromEntries(Object.entries(t.shortcutLabels).map(([k, v]) => [`shortcut:${k}`, v])) }).filter(([, v]) => typeof v === 'string') as [string, string][];
    const english = Object.fromEntries(texts(en));
    expect(texts(locale).filter(([, v]) => !v.trim() || v !== v.trim())).toEqual([]);
    expect(texts(locale).filter(([k, v]) => v === english[k]).map(([k]) => k).sort()).toEqual([...SAME[name]!].sort());
  });

  test('texts with values show all of them, in the language', () => {
    const number = (n: number) => n.toLocaleString(locale.code);
    for (const [fn, calls] of Object.entries(CALLS) as [string, unknown[][]][]) {
      for (const args of calls) {
        const text = call(locale, fn, args);
        for (const arg of args) {
          if (arg === undefined || ['before', 'after', 'inside'].includes(arg as string)) continue;
          expect(text, `${fn}(${args.join()})`).toContain(typeof arg === 'number' ? number(arg) : String(arg));
        }
        expect(text).not.toMatch(/undefined|NaN|\bbefore\b|\binside\b/);
        if (!['groupRowCount', 'pageRange', 'pageStatus', ...(SAME_CALLS[name] ?? [])].includes(fn)) expect(text, fn).not.toBe(call(en, fn, args));
      }
    }
  });

  test('before, after and inside read differently', () => {
    for (const fn of ['rowDragOver', 'rowDrop'] as const) {
      expect(new Set((['before', 'after', 'inside'] as const).map((p) => locale[fn]('A', p, 'B'))).size).toBe(3);
    }
  });

  test('its code is one Intl knows', () => {
    expect(Intl.NumberFormat.supportedLocalesOf(locale.code)).toEqual([locale.code]);
  });
});

test('large numbers are grouped as in the language', () => {
  expect(de.rowsCount(12345, undefined)).toBe('12.345 Zeilen');
  expect(fr.rowsCount(12345, undefined)).toBe('12\u202f345 lignes');
  expect(es.rowsCount(12345, undefined)).toBe('12.345 filas');
  expect(ja.rowsCount(12345, undefined)).toBe('12,345 行');
  expect(ar.rowsCount(12345, undefined)).toBe('الصفوف: ١٢٬٣٤٥');
});

test('one is singular; in French, so is zero', () => {
  expect(de.cellsFilled(1)).toBe('1 Zelle ausgefüllt');
  expect(de.rowsCount(1, undefined)).toBe('1 Zeile');
  expect(de.rowsCount(1, 5)).toBe('1 von 5 Zeilen');
  expect(es.cellsFilled(1)).toBe('1 celda rellenada');
  expect(es.rowsCount(0, undefined)).toBe('0 filas');
  expect(fr.cellsFilled(1)).toBe('1 cellule remplie');
  expect(fr.rowsCount(0, undefined)).toBe('0 ligne');
  expect(fr.rowsCount(2, undefined)).toBe('2 lignes');
});

test('joined conditions read as in English in most languages', () => {
  expect(en.filterJoined('> 10', 'and', '< 50')).toBe('> 10 and < 50');
  expect(de.filterJoined('Heute', 'oder', 'Leer')).toBe('Heute oder Leer');
});

test('Spanish says "u" before an o sound and "e" before an i sound', () => {
  expect(es.filterJoined('Vacío', 'o', 'Hoy')).toBe('Vacío u Hoy');
  expect(es.filterJoined('Hoy', 'o', 'Vacío')).toBe('Hoy o Vacío');
  expect(es.filterJoined('< 5', 'o', '8 – 10')).toBe('< 5 u 8 – 10');
  expect(es.filterJoined('< 5', 'o', '11 – 12')).toBe('< 5 u 11 – 12');
  expect(es.filterJoined('< 5', 'o', '110 – 120')).toBe('< 5 o 110 – 120');
  expect(es.filterJoined('Hoy', 'y', 'igual a “x”')).toBe('Hoy e igual a “x”');
  expect(es.filterJoined('Hoy', 'y', 'hielo')).toBe('Hoy y hielo');
  // An app's own word stays as it is.
  expect(es.filterJoined('Vacío', 'o bien', 'Hoy')).toBe('Vacío o bien Hoy');
});

test('Arabic writes "and" together with the next word', () => {
  expect(ar.filterJoined('> 10', 'و', 'فارغ')).toBe('> 10 وفارغ');
  expect(ar.filterJoined('> 10', 'أو', 'فارغ')).toBe('> 10 أو فارغ');
});

test('own texts go over a ready-made language', () => {
  const t = mergeLocale({ search: 'Finden', shortcutLabels: { copy: 'Kopie' } }, de);
  expect(t.search).toBe('Finden');
  expect(t.cancel).toBe(de.cancel);
  expect(t.shortcutLabels.copy).toBe('Kopie');
  expect(t.shortcutLabels.paste).toBe(de.shortcutLabels.paste);
});

test('column drag messages keep the wording the grids had', () => {
  expect(en.columnDragInstructions).toBe(
    'To pick up a column, press Space. Use the arrow keys to move it within its group, then press Space or Enter to drop it, or Escape to cancel.',
  );
  expect(en.columnDragPickedUp('A')).toBe('Picked up column A.');
  expect(en.columnDragOver('A', 'B')).toBe('Column A is over B.');
  expect(en.columnDragOverGroupPanel('A')).toBe('Column A is over the group-by panel.');
  expect(en.columnDragOutsideGroup('A')).toBe('Column A cannot move outside its group.');
  expect(en.columnDragNoTarget('A')).toBe('Column A is no longer over a drop target.');
  expect(en.columnDropped('A', 'B')).toBe('Dropped column A at B.');
  expect(en.columnDroppedOnGroupPanel('A')).toBe('Dropped column A on the group-by panel.');
  expect(en.columnDropCancelled).toBe('Drop cancelled.');
  expect(en.columnDragCancelled('A')).toBe('Moving column A was cancelled.');
});

test('Arabic says start and end: in a right-to-left grid, left columns sit on the right', () => {
  for (const text of [ar.pinLeft, ar.pinRight, ar.alignLeft, ar.alignRight, ar.shortcutLabels.alignLeft, ar.shortcutLabels.alignRight]) {
    expect(text).not.toMatch(/يسار|يمين/);
  }
});
