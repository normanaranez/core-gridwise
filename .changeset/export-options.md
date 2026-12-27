---
'@gridwise/core': minor
---

Export options: `ExportOptions` with `columns`, `csvDelimiter`, `csvDecimal` and `sheetName`, and the functions `mergeExportOptions`, `pickExportColumns`, `filterSelected`, `toSheetName` and `toExcelColumns`. `toCsvField`, `toCsv` and `exportCsv` take a CSV format, and `exportExcel` a sheet name. Call `toCsvField` in an arrow function when mapping (`row.map((v) => toCsvField(v))`), because its second parameter is now the format.

Fixed: Excel files show the time of dates that have one, instead of only the day. A date without a time is one at local midnight.
