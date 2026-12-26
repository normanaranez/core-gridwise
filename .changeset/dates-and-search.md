---
'@gridwise/core': minor
---

- Copied and exported dates keep the day the grid shows. East of UTC they were a day early.
- Copying uses `meta.exportValue`; `exportOnly` marks one that is only for files.
- `matchGlobal` ignores accents; `toSearchText` does the same for other searches.
- `aggregate` and `combineAggregates` find the earliest and latest date with `min` and `max`.
- An invalid date is copied and exported as a blank instead of failing.
