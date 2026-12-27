/**
 * The framework-free types core's functions take and return. Each package keeps its own public declarations in its
 * `types.ts` (its docs and its framework types live there); a type test in every package checks that both stay
 * assignable to each other, so a change here or there fails the build instead of drifting.
 */
import type { ColumnFilterValue } from './features/filter/filterFns.js';

/** The editors the grid ships with. */
export type BuiltInEditor = 'text' | 'number' | 'select' | 'date' | 'checkbox';

/** The rectangle a cell selection covers, as TanStack Table's `CellSelectionBounds`. */
export interface CellSelectionBounds {
  maxColumnIndex: number;
  maxRowIndex: number;
  minColumnIndex: number;
  minRowIndex: number;
}

/** Horizontal alignment of cell or header content. */
export type Align = 'left' | 'center' | 'right';

/** Row and header spacing. Each density has its own row and header height in the theme. */
export type Density = 'compact' | 'standard' | 'comfortable';

/** Which of the theme's color palettes the grid uses. */
export type ColorMode = 'light' | 'dark';

/** The kind of column filter: free text, number comparison, date comparison, or a list of values to pick from. */
export type FilterType = 'text' | 'number' | 'date' | 'set';

/** How many rows the user can select: none, one at a time, or many. */
export type SelectionMode = 'none' | 'single' | 'multiple';

/** A tab of the sidebar: column list, filters, or saved views. */
export type SidebarTab = 'columns' | 'filters' | 'views';

/**
 * A function type that is checked bivariantly, so a callback written for a
 * specific row type (`(row: Person) => boolean`) can be stored in column meta,
 * which is shared by every row type.
 */
export type BivariantFn<TArgs extends unknown[], TReturn> = {
  bivarianceHack(...args: TArgs): TReturn;
}['bivarianceHack'];

/** A value written to one cell of a CSV or Excel export. */
export type ExportCellValue = string | number | boolean | Date | null;

/** File format of an export. */
export type ExportFormat = 'csv' | 'xlsx';

/** Which rows an export includes: the selected rows, the rows loaded so far, or every row. */
export type ExportScope = 'selected' | 'loaded' | 'all';

/** What to export and how to write the file. */
export interface ExportOptions {
  /** File format. */
  format: ExportFormat;
  /** Which rows to export. Default: `'all'` for client data, `'loaded'` for server data. */
  scope?: ExportScope;
  /** File name without the extension. @default 'export' */
  fileName?: string;
  /** Whether the file starts with the column headers. @default true */
  includeHeaders?: boolean;
  /** Ids of the columns to export, in this order, hidden ones too. Default: the columns on screen. */
  columns?: string[];
  /** What separates the fields of a CSV file. Excel expects `';'` where the decimal separator is a comma. @default ',' */
  csvDelimiter?: ',' | ';' | '\t';
  /** Decimal separator of the numbers in a CSV file. @default '.' */
  csvDecimal?: '.' | ',';
  /** Name of the sheet in an Excel file. Characters Excel doesn't accept become spaces, and it is cut at 31. @default 'Sheet1' */
  sheetName?: string;
}

/** A built-in aggregation for group rows and footer totals. Non-numeric values are ignored, except by `count`; `min` and `max` also take dates. */
export type AggregationKind = 'sum' | 'avg' | 'min' | 'max' | 'count';

/** Extra options a grid column understands, stored on `columnDef.meta`. `TEditor` is the framework's editor component. */
export interface GridColumnMeta<TEditor = object> {
  /** Cell content alignment. Numbers default to right, text to left. */
  align?: Align;
  /** Header label alignment. Independent from `align` and from parent groups. */
  headerAlign?: Align;
  /** Plain-text label used in menus, the sidebar and exports when `header` is a function. */
  label?: string;
  /** Set to `false` to stop users pinning the column (header menu, sidebar, shortcut, or dragging it into a pinned area). @default true */
  pinnable?: boolean;
  /** Set to `false` to stop users dragging the column to a new position. Others can still be dropped next to it; use `lockPosition` to prevent that too. @default true */
  movable?: boolean;
  /** Set to `false` to stop users resizing or autosizing the column. @default true */
  resizable?: boolean;
  /** Set to `false` to stop users sorting by the column. @default true */
  sortable?: boolean;
  /** Set to `false` to hide the column's filter. @default true */
  filterable?: boolean;
  /** Which filter the column shows. Default: `'number'` or `'date'` from `dataType`, otherwise `'text'`. */
  filterType?: FilterType;
  /** Static options for the set filter. Client grids derive them from data when omitted. */
  filterOptions?: ReadonlyArray<string>;
  /** Set to `false` to stop users hiding the column. @default true */
  hideable?: boolean;
  /**
   * With `columnRenaming`, whether users can rename the column. Default: `true` when `header` is a string, `false` when
   * it is your own component, whose content a new name replaces.
   */
  renamable?: boolean;
  /** Keeps the column at its position: it cannot be dragged and others cannot be dropped past it. */
  lockPosition?: boolean;
  /** Set to `false` to leave the column out of CSV/Excel exports and copied rows. @default true */
  exportable?: boolean;
  /** Formats the value for display, copy and export. */
  valueFormatter?: BivariantFn<[value: unknown, row: unknown], string>;
  /** Overrides the value written to CSV/Excel and copied. */
  exportValue?: BivariantFn<[value: unknown, row: unknown], ExportCellValue>;
  /** Marks the value as numeric for default alignment, filters and Excel output. */
  dataType?: 'text' | 'number' | 'date' | 'boolean';
  /**
   * Lets users edit this column's cells. A function decides per row (it gets the app's source row). Group rows,
   * auto-created tree parents and server group rows are never editable.
   */
  editable?: boolean | BivariantFn<[row: unknown], boolean>;
  /**
   * Built-in editor, or your own component. Default: from `dataType` (number → 'number', date → 'date',
   * boolean → 'checkbox', otherwise 'text').
   */
  editor?: BuiltInEditor | TEditor;
  /** Choices for the 'select' editor (also passed to custom editors as `options`). */
  editorOptions?: ReadonlyArray<{ label: string; value: unknown }>;
  /** Returns an error message to block an edit, or null/undefined to accept it. Runs on commit and for each pasted value. */
  validate?: BivariantFn<[value: unknown, row: unknown], string | null | undefined>;
  /** Turns pasted or typed text into the column's value. Default: by editor type (numbers accept `1234.5` and the locale's format). */
  valueParser?: BivariantFn<[text: string, row: unknown], unknown>;
  /**
   * How the column is summarized in group rows, tree parents and footer totals (`showFooterTotals`): a built-in
   * kind, or a function that gets the values and returns the summary.
   */
  aggregation?: AggregationKind | BivariantFn<[values: unknown[]], unknown>;
  /** Background of the column's header cell: any CSS colour, such as `'#eef2ff'`, `'var(--brand-50)'` or `light-dark(…)`. */
  headerBgColor?: string;
  /**
   * Background of the column's cells: one CSS colour, or a function that gets the value and the app's source row
   * and returns a colour (null or undefined for none). Applies to data rows, not group rows or footer totals. Row
   * hover, selected rows and selected ranges still show over it.
   */
  cellBgColor?: string | BivariantFn<[value: unknown, row: unknown], string | null | undefined>;
  /** Set to `false` to keep the column at its own width when columns are sized to fit the grid (`fitColumns`). @default true */
  fit?: boolean;
}

/** One sorted column. The order of items in a sort list is the sort priority. */
export interface SortItem {
  /** The column id. */
  id: string;
  /** `true` sorts descending, `false` ascending. */
  desc: boolean;
}

/** One column filter: the column id and its filter value. */
export interface FilterItem {
  /** The column id. */
  id: string;
  /** The filter, e.g. `{ kind: 'text', op: 'contains', value: 'ada' }`. */
  value: ColumnFilterValue;
}

/** A column's alignment as the user set it, overriding the column definition. */
export interface AlignmentConfig {
  /** Cell content alignment. */
  align?: Align;
  /** Header label alignment. */
  headerAlign?: Align;
}

/** Serializable grid layout: everything a user can change about the grid. */
export interface GridConfig {
  /** Your app's config version (`configVersion`); a stored config with an older one goes through `migrate`. */
  version: number;
  /**
   * The grid's own format version, set by the grid. Stored configs without it are read as version 1 and upgraded
   * automatically, so a grid update never needs your `migrate`. Leave it out when you build a config by hand.
   */
  schemaVersion?: number;
  /** Leaf column ids in display order. */
  columnOrder: string[];
  /** Column id → width in pixels, for columns the user resized. */
  columnSizing: Record<string, number>;
  /** Column id → whether it's shown. Columns not listed are shown. */
  columnVisibility: Record<string, boolean>;
  /** Column ids pinned to each side. */
  columnPinning: { left: string[]; right: string[] };
  /** Sorted columns, in priority order. */
  sorting: SortItem[];
  /** Active column filters. */
  columnFilters: FilterItem[];
  /** The quick search text; `''` when empty. */
  globalFilter: string;
  /** Column id → alignment the user chose. */
  alignment: Record<string, AlignmentConfig>;
  /** Column id → the title the user gave it. Left out when no column is renamed. */
  columnLabels?: Record<string, string>;
  /** Grouped column ids, outermost first. */
  grouping: string[];
  /** Whether the sidebar is open. */
  sidebarOpen: boolean;
  /** Row spacing. */
  density: Density;
}

/**
 * A config you pass to the grid (`config`, a built-in view): like `GridConfig`, but the fields the grid can fill in
 * itself may be left out.
 */
export type GridConfigInput = Omit<GridConfig, 'globalFilter' | 'grouping' | 'sidebarOpen' | 'density'> &
  Partial<Pick<GridConfig, 'globalFilter' | 'grouping' | 'sidebarOpen' | 'density'>>;

/** Key-value storage used for config and saved views. May be sync or async. */
export interface StorageAdapter {
  /** Returns the stored string, or `null` when there is none. */
  get(key: string): string | null | Promise<string | null>;
  /** Stores a string under `key`. */
  set(key: string, value: string): void | Promise<void>;
  /** Deletes `key`. */
  remove(key: string): void | Promise<void>;
}

/** A saved view: a named grid layout the user can switch to. */
export interface GridView {
  /** Unique id. */
  id: string;
  /** Name shown in the views list. */
  name: string;
  /** The layout applied when the view is chosen. */
  config: GridConfigInput;
  /** Built-in views passed through the `views` prop are read-only. */
  readOnly?: boolean;
}

/** Saved views and which one is in use. */
export interface ViewsState {
  /** Built-in views first, then the user's own. */
  views: GridView[];
  /** The view currently applied, or null. */
  activeViewId: string | null;
  /** The view applied when the grid loads, or null. */
  defaultViewId: string | null;
}

/** One group returned by `fetchGroups`. */
export interface GroupResult {
  /** Stable and unique among its siblings; sent back in `groupKeys` when the group is opened. */
  key: string;
  /** Shown in the group row, formatted by the grouped column. Defaults to `key`. */
  value?: unknown;
  /** Rows in the group, shown as "(n)". */
  count: number;
  /** Column id → aggregated value, shown in that column of the group row. */
  aggregates?: Record<string, unknown>;
}

/**
 * Row selection keyed by row id. `mode: 'all'` means every row on the server is
 * selected except `excludedIds`, so selecting across pages never loads them.
 */
export type SelectionState =
  | { mode: 'some'; selectedIds: string[] }
  | { mode: 'all'; excludedIds: string[] };

/** Keyboard shortcut settings (the `hotkeys` prop). */
export interface HotkeysOptions {
  /** Set to `false` to turn off the grid's keyboard handling: shortcuts and arrow-key navigation. @default true */
  enabled?: boolean;
  /** Override or disable (`null`) individual shortcuts by action id. */
  bindings?: Partial<Record<GridHotkeyAction, string | null>>;
}

/** Names of the configurable keyboard shortcuts, used as keys of `hotkeys.bindings`. */
export type GridHotkeyAction =
  | 'copy'
  | 'selectAll'
  | 'toggleRowSelection'
  | 'focusSearch'
  | 'openFilter'
  | 'alignLeft'
  | 'alignCenter'
  | 'alignRight'
  | 'cyclePin'
  | 'toggleSidebar'
  | 'undo'
  | 'redo'
  | 'export'
  | 'help'
  | 'paste'
  | 'toggleExpand'
  | 'clearCells'
  /** Fill down the selection (with `fillHandle`). */
  | 'fillDown';

/** Sidebar settings (the `sidebar` prop). */
export interface SidebarOptions {
  /** Whether the sidebar (its button strip and its toolbar toggle) is available. It starts closed unless `initialConfig.sidebarOpen` is true. @default true */
  enabled?: boolean;
  /** Which side of the grid the sidebar opens on. @default 'right' */
  position?: 'left' | 'right';
  /**
   * Shows the strip of panel buttons on the grid's edge. Set to `false` to open the panels only from your own
   * controls, with `ref.openSidebar()` and `ref.closeSidebar()`. @default true
   */
  buttons?: boolean;
  /** Shows the Columns tab. Default: on, unless `tabs` is given and leaves it out. */
  columns?: boolean;
  /** Shows the Filters tab. Default: off, unless `tabs` lists it. */
  filters?: boolean;
  /** Shows the Views tab (saved views). Default: off, unless `tabs` lists it. */
  views?: boolean;
  /** The order of the tabs. A tab listed here is on unless its flag is `false`; tabs turned on by a flag but not listed come after. Each tab gets a button in the sidebar's strip; with none, there is no sidebar. @default ['columns', 'filters', 'views'] */
  tabs?: SidebarTab[];
  /** The tab shown first. Default: the first tab shown. */
  defaultTab?: SidebarTab;
}
