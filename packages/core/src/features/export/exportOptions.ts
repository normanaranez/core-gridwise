import type { ExportOptions, SelectionState } from '../../types.js';

/**
 * The options for one export: the ones given, then the grid's `exportDefaults`. The defaults' `format` and `scope` only
 * preselect the export menu, so they are left out here.
 */
export function mergeExportOptions(options: ExportOptions, defaults: Partial<ExportOptions> | undefined): ExportOptions {
  const { format: _format, scope: _scope, ...rest } = defaults ?? {};
  const given = Object.fromEntries(Object.entries(options).filter(([, value]) => value !== undefined));
  return { ...rest, ...given } as ExportOptions;
}

interface ExportableColumn {
  id: string;
  columnDef: { meta?: { exportable?: boolean } | undefined };
}

/**
 * The columns to export, never one with `exportable: false`: the ones on screen, or the ones `ids` names, in that order.
 * `all` is where `ids` are looked up, so it includes hidden columns. Unknown ids and repeats are skipped.
 */
export function pickExportColumns<TColumn extends ExportableColumn>(
  shown: readonly TColumn[],
  all: readonly TColumn[],
  ids: readonly string[] | undefined,
): TColumn[] {
  const byId = ids && new Map(all.map((c) => [c.id, c]));
  const picked = byId ? [...new Set(ids)].map((id) => byId.get(id)) : shown;
  return picked.filter((c): c is TColumn => c !== undefined && c.columnDef.meta?.exportable !== false);
}

/** The selected ones of `rows`, such as every row fetched from the server after "select all". */
export function filterSelected<TRow>(rows: readonly TRow[], state: SelectionState, getRowId: (row: TRow, index: number) => string): TRow[] {
  const all = state.mode === 'all';
  const ids = new Set(all ? state.excludedIds : state.selectedIds);
  return rows.filter((row, index) => ids.has(getRowId(row, index)) !== all);
}
