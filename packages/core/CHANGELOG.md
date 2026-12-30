# @gridwise/core

## 0.10.1

### Patch Changes

- [#9](https://github.com/normanaranez/core-gridwise/pull/9) [`8894431`](https://github.com/normanaranez/core-gridwise/commit/8894431c42b7ddbbcc8f56087f56da5aaafca79e) Thanks [@normanaranez](https://github.com/normanaranez)! - Muted text in the default theme (row counts, group counts, placeholders) is slightly stronger, so it is readable on hovered and selected rows: at least 4.5:1, as WCAG AA asks. `--dg-text-muted` is now `#5a697f` in light mode and `#a8afbb` in dark mode.

## 0.10.0

### Minor Changes

- [#6](https://github.com/normanaranez/core-gridwise/pull/6) [`7490102`](https://github.com/normanaranez/core-gridwise/commit/749010203563abf7c5f9c965b2f8ed2fb59698bd) Thanks [@normanaranez](https://github.com/normanaranez)! - Export options: `ExportOptions` with `columns`, `csvDelimiter`, `csvDecimal` and `sheetName`, and the functions `mergeExportOptions`, `pickExportColumns`, `filterSelected`, `toSheetName` and `toExcelColumns`. `toCsvField`, `toCsv` and `exportCsv` take a CSV format, and `exportExcel` a sheet name. Call `toCsvField` in an arrow function when mapping (`row.map((v) => toCsvField(v))`), because its second parameter is now the format.
  
  Fixed: Excel files show the time of dates that have one, instead of only the day. A date without a time is one at local midnight.

## 0.9.0

### Minor Changes

- [#5](https://github.com/normanaranez/core-gridwise/pull/5) [`8a7eb2b`](https://github.com/normanaranez/core-gridwise/commit/8a7eb2b89369e7fb1237f5b82d3b926921b71c27) Thanks [@normanaranez](https://github.com/normanaranez)! - Six more date filters that need no value: `yesterday`, `last30Days`, `lastMonth`, `thisQuarter`, `thisYear` and `lastYear`, with texts in all six languages. New `DateFilterPreset` type, and `datePresets`, `dateFilterOps`, `dateOpNeedsValue` and `dateFilterTexts` for the grids' editors.

## 0.8.0

### Minor Changes

- [#4](https://github.com/normanaranez/core-gridwise/pull/4) [`3587c2b`](https://github.com/normanaranez/core-gridwise/commit/3587c2b453f88a0f61009b4941c5316a95a5607c) Thanks [@normanaranez](https://github.com/normanaranez)! - New locale text `filterJoined`, which puts two filter conditions in one text. Spanish now says "u" before "hoy", and Arabic writes "and" together with the next word.

## 0.7.0

### Minor Changes

- [#1](https://github.com/normanaranez/core-gridwise/pull/1) [`ba6b400`](https://github.com/normanaranez/core-gridwise/commit/ba6b400c4ef58924eee5163874c82b72d528d68e) Thanks [@normanaranez](https://github.com/normanaranez)! - Text, number and date filters can hold several conditions, joined by "and" or "or": `{ kind: 'number', op: 'greaterThan', value: 10, join: 'and', more: [{ op: 'lessThan', value: 50 }] }`. `matchFilter`, `matchText`, `matchNumber`, `matchDate` and `isFilterEmpty` read them, and saved layouts keep them. New `normalizeFilter` drops unfinished conditions. Five new texts in all six languages. Filters with one condition don't change, except that a number "between" whose end is `null` (what `NaN` becomes in JSON) now means "from the start value", as `NaN` does.

## 0.6.0

### Minor Changes

- [`a120de8`](https://github.com/normanaranez/core-gridwise/commit/a120de80bbd8f779da356b9fc5ee18a979c4766d) Thanks [@normanaranez](https://github.com/normanaranez)! - `summarizeSelection` and `selectionSummaryTexts`: the average, count, minimum, maximum and sum of the selected cells, with their texts in all six languages.

## 0.5.0

### Minor Changes

- [`a3ab895`](https://github.com/normanaranez/core-gridwise/commit/a3ab8950e754f1862d3d1597297901f961b89da3) Thanks [@normanaranez](https://github.com/normanaranez)! - Ready-made texts in German, French, Spanish, Japanese and Arabic (`de`, `fr`, `es`, `ja`, `ar`). The locale also has the screen-reader texts for dragging columns, which were fixed in English.

## 0.4.0

### Minor Changes

- [`3126768`](https://github.com/normanaranez/core-gridwise/commit/3126768dc67b3316c3065f7116aefe4f8a1e0a92) Thanks [@normanaranez](https://github.com/normanaranez)! - `fillSeries` and `continueSeries` work out the next values when a fill continues a series of numbers or dates.

## 0.3.0

### Minor Changes

- [`b7dd672`](https://github.com/normanaranez/core-gridwise/commit/b7dd6722470d150bcaec594199d2a3bd9430c3de) Thanks [@normanaranez](https://github.com/normanaranez)! - - Copied and exported dates keep the day the grid shows. East of UTC they were a day early.
  - Copying uses `meta.exportValue`; `exportOnly` marks one that is only for files.
  - `matchGlobal` ignores accents; `toSearchText` does the same for other searches.
  - `aggregate` and `combineAggregates` find the earliest and latest date with `min` and `max`.
  - An invalid date is copied and exported as a blank instead of failing.

## 0.2.0

### Minor Changes

- [`d9aaa2e`](https://github.com/normanaranez/core-gridwise/commit/d9aaa2e8cd8de1dce533c3260e65f8f61f5a3fc2) Thanks [@normanaranez](https://github.com/normanaranez)! - Renamed columns: `GridConfig.columnLabels`, the `renamable` column option, `setColumnLabel`, `mergeConfig`, and the `renameColumn` and `columnName` locale strings.

## 0.1.1

### Patch Changes

- Development warnings no longer appear in production browser builds.

## 0.1.0

First release: the framework-free logic of `@gridwise/react` 4.7.1 (react-gridwise@aed373c), moved here unchanged.
