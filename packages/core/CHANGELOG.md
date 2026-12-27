# @gridwise/core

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
